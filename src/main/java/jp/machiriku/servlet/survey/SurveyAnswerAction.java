package jp.machiriku.servlet.survey;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jp.machiriku.tool.Action;

/** 来店後アンケート回答（R03 / S26）画面を表示するAction。 */
public class SurveyAnswerAction extends Action {
    @Override
    public void execute(HttpServletRequest req, HttpServletResponse res) throws Exception {
        SurveyViews.forward(req, res, SurveyViews.ANSWER);
    }
}
