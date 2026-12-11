package jp.machiriku.servlet.survey;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertSame;

import java.lang.reflect.Proxy;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.junit.Test;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jp.machiriku.bean.User;
import jp.machiriku.tool.Action;
import jp.machiriku.tool.FrontController;

/** 来店アンケート系6Actionのフォワード先・FrontController解決・HTTPメソッド制御を検証する。 */
public class SurveyActionsTest {

    private record RouteCase(String servletPath, Action action, String expectedView) { }

    private static List<RouteCase> allCases() {
        return List.of(
                new RouteCase("/jp/machiriku/servlet/survey/SurveyManage.action", new SurveyManageAction(), SurveyViews.MANAGE),
                new RouteCase("/jp/machiriku/servlet/survey/SurveyAdd.action", new SurveyAddAction(), SurveyViews.ADD),
                new RouteCase("/jp/machiriku/servlet/survey/SurveyPreview.action", new SurveyPreviewAction(), SurveyViews.PREVIEW),
                new RouteCase("/jp/machiriku/servlet/survey/SurveyQr.action", new SurveyQrAction(), SurveyViews.QR),
                new RouteCase("/jp/machiriku/servlet/survey/SurveyAnswer.action", new SurveyAnswerAction(), SurveyViews.ANSWER),
                new RouteCase("/jp/machiriku/servlet/survey/SurveyResult.action", new SurveyResultAction(), SurveyViews.RESULT)
        );
    }

    @Test
    public void anonymousGetPostAndHeadForwardToWebInfSurveyViews() throws Exception {
        for (RouteCase tc : allCases()) {
            for (String method : List.of("GET", "POST", "HEAD")) {
                Harness h = new Harness(method, tc.servletPath());
                tc.action().execute(h.request, h.response);
                assertEquals(tc.expectedView(), h.forwarded);
                assertEquals(0, h.errorStatus);
                assertNull(h.attributes.get("signedInUser"));
            }
        }
    }

    @Test
    public void signedInUserIsAttachedToRequestAndForwarded() throws Exception {
        User user = new User();
        user.setUserId(42);
        user.setUserRole("BUSINESS");
        user.setAccountStatus("ACTIVE");
        user.setDisplayName("テスト事業主");

        for (RouteCase tc : allCases()) {
            Harness h = new Harness("GET", tc.servletPath());
            h.sessionValues.put("user", user);
            h.hasSession = true;
            tc.action().execute(h.request, h.response);
            assertEquals(tc.expectedView(), h.forwarded);
            assertSame(user, h.attributes.get("signedInUser"));
        }
    }

    @Test
    public void frontControllerResolvesAndDispatchesAllSixSurveyActions() throws Exception {
        FrontController fc = new FrontController();
        for (RouteCase tc : allCases()) {
            Harness getReq = new Harness("GET", tc.servletPath());
            fc.doGet(getReq.request, getReq.response);
            assertEquals(tc.expectedView(), getReq.forwarded);
            assertEquals(0, getReq.errorStatus);

            Harness postReq = new Harness("POST", tc.servletPath());
            fc.doPost(postReq.request, postReq.response);
            assertEquals(tc.expectedView(), postReq.forwarded);
            assertEquals(0, postReq.errorStatus);
        }
    }

    @Test
    public void unsupportedHttpMethodsReturnMethodNotAllowedWithAllowHeader() throws Exception {
        for (RouteCase tc : allCases()) {
            for (String method : List.of("PUT", "DELETE")) {
                Harness h = new Harness(method, tc.servletPath());
                tc.action().execute(h.request, h.response);
                assertEquals(HttpServletResponse.SC_METHOD_NOT_ALLOWED, h.errorStatus);
                assertEquals("GET, POST, HEAD", h.responseHeaders.get("Allow"));
                assertNull(h.forwarded);
            }
        }
    }

    private static final class Harness {
        final String method;
        final String servletPath;
        final Map<String, Object> attributes = new HashMap<>();
        final Map<String, Object> sessionValues = new HashMap<>();
        final Map<String, String> responseHeaders = new HashMap<>();
        boolean hasSession = false;
        String forwarded;
        int errorStatus;

        final HttpSession session = (HttpSession) Proxy.newProxyInstance(
                Harness.class.getClassLoader(),
                new Class<?>[] { HttpSession.class },
                (proxy, m, args) -> switch (m.getName()) {
                    case "getAttribute" -> sessionValues.get(args[0]);
                    case "setAttribute" -> { sessionValues.put((String) args[0], args[1]); yield null; }
                    case "removeAttribute" -> { sessionValues.remove(args[0]); yield null; }
                    default -> null;
                });

        final HttpServletRequest request;

        final HttpServletResponse response = (HttpServletResponse) Proxy.newProxyInstance(
                Harness.class.getClassLoader(),
                new Class<?>[] { HttpServletResponse.class },
                (proxy, m, args) -> switch (m.getName()) {
                    case "setHeader", "addHeader" -> { responseHeaders.put((String) args[0], (String) args[1]); yield null; }
                    case "sendError" -> { errorStatus = (Integer) args[0]; yield null; }
                    case "isCommitted" -> errorStatus != 0 || forwarded != null;
                    default -> null;
                });

        Harness(String method, String servletPath) {
            this.method = method;
            this.servletPath = servletPath;
            this.request = (HttpServletRequest) Proxy.newProxyInstance(
                    Harness.class.getClassLoader(),
                    new Class<?>[] { HttpServletRequest.class },
                    (proxy, m, args) -> switch (m.getName()) {
                        case "getMethod" -> this.method;
                        case "getServletPath" -> this.servletPath;
                        case "getContextPath" -> "/machiriku";
                        case "getSession" -> {
                            boolean create = args == null || args.length == 0 || Boolean.TRUE.equals(args[0]);
                            if (create) { hasSession = true; }
                            yield hasSession ? session : null;
                        }
                        case "getAttribute" -> attributes.get(args[0]);
                        case "setAttribute" -> { attributes.put((String) args[0], args[1]); yield null; }
                        case "getContentType" -> null;
                        case "getRequestDispatcher" -> {
                            String path = (String) args[0];
                            yield (RequestDispatcher) Proxy.newProxyInstance(
                                    Harness.class.getClassLoader(),
                                    new Class<?>[] { RequestDispatcher.class },
                                    (dProxy, dm, dArgs) -> {
                                        if ("forward".equals(dm.getName())) {
                                            forwarded = path;
                                        }
                                        return null;
                                    });
                        }
                        default -> null;
                    });
        }
    }
}
