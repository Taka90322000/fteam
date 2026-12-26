package jp.machiriku.servlet.coupon;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jp.machiriku.servlet.MemberSession;

/** クーポン系画面のビューパス定数と共通フォワード処理。 */
public final class CouponViews {
    public static final String MANAGE = "/WEB-INF/views/coupons/manage.jsp";
    public static final String ADD = "/WEB-INF/views/coupons/add.jsp";
    public static final String LIST = "/WEB-INF/views/coupons/list.jsp";
    public static final String USE = "/WEB-INF/views/coupons/use.jsp";

    private CouponViews() { }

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
