package jp.machiriku.servlet.notification;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jp.machiriku.tool.Action;

/** 通知の設定（S19）画面を表示するAction。 */
public class NotificationSettingsAction extends Action {
    @Override
    public void execute(HttpServletRequest req, HttpServletResponse res) throws Exception {
        NotificationViews.forward(req, res, NotificationViews.SETTINGS);
    }
}
