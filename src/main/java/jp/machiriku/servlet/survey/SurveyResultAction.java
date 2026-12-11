package jp.machiriku.servlet.survey;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jp.machiriku.tool.Action;

/** 来店アンケート集計（B07 / S27）画面を表示するAction。 */
public class SurveyResultAction extends Action {
    @Override
    public void execute(HttpServletRequest req, HttpServletResponse res) throws Exception {
        SurveyViews.forward(req, res, SurveyViews.RESULT);
    }
}
