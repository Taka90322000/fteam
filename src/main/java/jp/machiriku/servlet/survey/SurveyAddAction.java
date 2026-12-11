package jp.machiriku.servlet.survey;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jp.machiriku.tool.Action;

/** 来店アンケート作成・編集（B05 / S23）画面を表示するAction。 */
public class SurveyAddAction extends Action {
    @Override
    public void execute(HttpServletRequest req, HttpServletResponse res) throws Exception {
        SurveyViews.forward(req, res, SurveyViews.ADD);
    }
}
