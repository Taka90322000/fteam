package jp.machiriku.servlet.support;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jp.machiriku.tool.Action;

/** 開店の相談（S21）画面を表示するAction。 */
public class SupportServiceAction extends Action {
    @Override
    public void execute(HttpServletRequest req, HttpServletResponse res) throws Exception {
        SupportViews.forward(req, res, SupportViews.SERVICE);
    }
}
