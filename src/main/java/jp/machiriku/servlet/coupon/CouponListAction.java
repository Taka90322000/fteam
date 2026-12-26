package jp.machiriku.servlet.coupon;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jp.machiriku.tool.Action;

/** 受け取ったクーポン（S30 / R04）画面を表示するAction。 */
public class CouponListAction extends Action {
    @Override
    public void execute(HttpServletRequest req, HttpServletResponse res) throws Exception {
        CouponViews.forward(req, res, CouponViews.LIST);
    }
}
