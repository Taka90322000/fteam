package jp.machiriku.servlet.notification;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jp.machiriku.servlet.MemberSession;

/** お知らせ（通知一覧）画面のビューパス定数と共通フォワード処理。 */
public final class NotificationViews {
    public static final String LIST = "/WEB-INF/views/notification/list.jsp";
    public static final String SETTINGS = "/WEB-INF/views/notification/settings.jsp";

    private NotificationViews() { }

    static void forward(HttpServletRequest req, HttpServletResponse res, String viewPath) throws Exception {
        String method = req.getMethod();
        if (!"GET".equalsIgnoreCase(method) && !"POST".equalsIgnoreCase(method) && !"HEAD".equalsIgnoreCase(method)) {
            res.setHeader("Allow", "GET, POST, HEAD");
            res.sendError(HttpServletResponse.SC_METHOD_NOT_ALLOWED);
            return;
        }
        // 将来のDB/DAO連携時はここで MemberSession.requireCurrentUser(...) と notifications テーブル参照を有効化する。
        HttpSession session = req.getSession(false);
        req.setAttribute("signedInUser", MemberSession.signedInUser(session));
        req.getRequestDispatcher(viewPath).forward(req, res);
    }
}
