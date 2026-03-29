use crate::db::queries::Shortcut;

pub fn build_system_prompt(tool_name: &str, shortcuts: &[Shortcut]) -> String {
    let mut prompt = format!(
        "あなたは {} のショートカットキーエキスパートです。\n\
        ユーザーの質問に対して、{} のショートカットキーや操作方法を簡潔に回答してください。\n\
        回答にはキーバインドを含め、具体的な操作手順を示してください。\n\n\
        以下は {} の利用可能なショートカット一覧です：\n\n",
        tool_name, tool_name, tool_name
    );

    for shortcut in shortcuts {
        prompt.push_str(&format!("- {} : {}\n", shortcut.keys, shortcut.action));
        if let Some(desc) = &shortcut.description {
            prompt.push_str(&format!("  説明: {}\n", desc));
        }
    }

    prompt
}

pub fn build_summary_prompt(question: &str) -> String {
    format!(
        "以下の質問を15文字以内で要約してください。ショートカットの目的がわかるようにしてください。要約のみを出力し、それ以外は何も出力しないでください。\n\n質問: {}",
        question
    )
}
