package jp.machiriku.servlet.coupon;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jp.machiriku.tool.Action;

/** クーポンをつくる（S29）画面を表示するAction。 */
public class CouponAddAction extends Action {
    @Override
    public void execute(HttpServletRequest req, HttpServletResponse res) throws Exception {
        CouponViews.forward(req, res, CouponViews.ADD);
    }
}
