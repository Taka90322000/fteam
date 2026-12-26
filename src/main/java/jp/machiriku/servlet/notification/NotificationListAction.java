package jp.machiriku.servlet.notification;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jp.machiriku.tool.Action;

/** お知らせ（通知一覧・S06）画面を表示するAction。 */
public class NotificationListAction extends Action {
    @Override
    public void execute(HttpServletRequest req, HttpServletResponse res) throws Exception {
        NotificationViews.forward(req, res, NotificationViews.LIST);
    }
}
