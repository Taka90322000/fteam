package jp.machiriku.servlet.coupon;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jp.machiriku.tool.Action;

/** クーポン管理（S28）画面を表示するAction。 */
public class CouponManageAction extends Action {
    @Override
    public void execute(HttpServletRequest req, HttpServletResponse res) throws Exception {
        CouponViews.forward(req, res, CouponViews.MANAGE);
    }
}
