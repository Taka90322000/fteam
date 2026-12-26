package jp.machiriku.servlet.coupon;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jp.machiriku.tool.Action;

/** クーポンを使う（S31 / R05）画面を表示するAction。 */
public class CouponUseAction extends Action {
    @Override
    public void execute(HttpServletRequest req, HttpServletResponse res) throws Exception {
        CouponViews.forward(req, res, CouponViews.USE);
    }
}
