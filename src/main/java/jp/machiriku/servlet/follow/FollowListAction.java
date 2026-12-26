package jp.machiriku.servlet.follow;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jp.machiriku.tool.Action;

/** フォローしている物件一覧（S04）画面を表示するAction。 */
public class FollowListAction extends Action {
    @Override
    public void execute(HttpServletRequest req, HttpServletResponse res) throws Exception {
        FollowViews.forward(req, res, FollowViews.LIST);
    }
}
