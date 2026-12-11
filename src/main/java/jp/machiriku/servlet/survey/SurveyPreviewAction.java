package jp.machiriku.servlet.survey;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jp.machiriku.tool.Action;

/** アンケート公開前確認・プレビュー（S24）画面を表示するAction。 */
public class SurveyPreviewAction extends Action {
    @Override
    public void execute(HttpServletRequest req, HttpServletResponse res) throws Exception {
        SurveyViews.forward(req, res, SurveyViews.PREVIEW);
    }
}
