package jp.machiriku.servlet.survey;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jp.machiriku.servlet.MemberSession;

/** 来店アンケート系画面のビューパス定数と共通フォワード処理。 */
public final class SurveyViews {
    public static final String MANAGE  = "/WEB-INF/views/surveys/manage.jsp";
    public static final String ADD     = "/WEB-INF/views/surveys/add.jsp";
    public static final String PREVIEW = "/WEB-INF/views/surveys/preview.jsp";
    public static final String QR      = "/WEB-INF/views/surveys/qr.jsp";
    public static final String ANSWER  = "/WEB-INF/views/surveys/answer.jsp";
    public static final String RESULT  = "/WEB-INF/views/surveys/result.jsp";

    private SurveyViews() { }

    static void forward(HttpServletRequest req, HttpServletResponse res, String viewPath) throws Exception {
        String method = req.getMethod();
        if (!"GET".equalsIgnoreCase(method) && !"POST".equalsIgnoreCase(method) && !"HEAD".equalsIgnoreCase(method)) {
            res.setHeader("Allow", "GET, POST, HEAD");
            res.sendError(HttpServletResponse.SC_METHOD_NOT_ALLOWED);
            return;
        }
        // 将来のDB/DAO連携時はここで MemberSession.requireCurrentUser(...) によるロール認可を有効化する。
        HttpSession session = req.getSession(false);
        req.setAttribute("signedInUser", MemberSession.signedInUser(session));
        req.getRequestDispatcher(viewPath).forward(req, res);
    }
}
