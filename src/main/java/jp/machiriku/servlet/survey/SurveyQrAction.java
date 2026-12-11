package jp.machiriku.servlet.survey;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jp.machiriku.tool.Action;

/** 店内掲示用QRコード（B06 / S25）画面を表示するAction。 */
public class SurveyQrAction extends Action {
    @Override
    public void execute(HttpServletRequest req, HttpServletResponse res) throws Exception {
        SurveyViews.forward(req, res, SurveyViews.QR);
    }
}
