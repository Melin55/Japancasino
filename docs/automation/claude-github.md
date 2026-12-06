# GitHubからClaude Codeに実装させる

Web版Claude・デスクトップ共有・Claude GitHub Appは不要です。公式のClaude Code CLI（固定版2.1.337）をGitHub Actionsで実行します。起動したリポジトリのソースと指定したIssueをAnthropicに渡して実装し、テスト後にドラフトPRを作ります。

## 初回設定

1. ゲーム本体のPR #5と、この自動化PRをmainにマージします。初期版のテストがない状態では停止します。
2. Anthropic ConsoleでAPIキーを用意します。Claude Web版のサブスクリプションとは別のAPI利用料金がかかります。
3. GitHubのSettings → Secrets and variables → Actions → New repository secretで、名前を`ANTHROPIC_API_KEY`として登録します。値はチャットやIssueには貼り付けないでください。
4. Settings → Actions → General → Workflow permissionsで「Allow GitHub Actions to create and approve pull requests」を有効にします。このワークフローはPRの承認・マージはしません。組織ポリシーで禁止されている場合は管理者による設定が必要です。
5. リポジトリでActionsが利用可能か確認します。

Secrets設定：https://github.com/Melin55/Japancasino/settings/secrets/actions
Actions設定：https://github.com/Melin55/Japancasino/settings/actions

## 毎回の使い方

1. 「Claudeへの実装依頼」テンプレートでIssueを作成します。
2. Actions → Claude implementation → Run workflowを開きます。
3. ブランチはmain、issue_numberにIssueの数字だけを入力して実行します。
4. 実行結果のSummaryにドラフトPRのURLが表示されます。テスト結果と差分を確認してマージします。サイトの更新は別作業です。

Issueの例：

> 途中再開の案内を改善してください。再開する練習番号と残りの練習数を表示し、既存の保存データと採点を維持してください。再開データがない場合には案内を出さないことを完了条件とします。

## 実行範囲と上限

- 手動起動のみ。Issue投稿や外部ユーザーのコメントでは起動しません。起動にはリポジトリの適切な書込権限が必要です。
- デフォルトブランチだけで起動。そこから実行ごとに別ブランチを作成します。
- Claudeの1回の実行は最大25ターン、API予算3米ドル。ジョブ全体は20分でタイムアウトします。予算はCLIが管理する上限で、GitHub Actions料金や他の実行・API利用は含みません。
- APIキー未登録、閉じたIssue、PR番号の入力、テスト失敗、予算到達時はPR作成前に停止します。
- 変更を認めるのはpublic/・tests/・docs/（automation/を除く）・README.mdだけです。依存追加・ワークフロー修正は別の通常PRで行ってください。
- ClaudeにはGitHubトークンを渡しません。GitHubによるIssue取得とPR作成は別ステップで行います。
- Issueの内容と生成コードはレビュー対象です。自動チェックはすべての誤動作や不適切な変更を検出する保証ではありません。
- ブランチのpushが成功してPR作成だけ失敗した場合は、Actionsの権限設定を確認し、残った`claude/issue-…`ブランチから手動でPRを作れます。
- GITHUB_TOKENによるPR作成は、別のpush／pull_requestワークフローを通常起動しません。必要なテストはこのワークフロー内で実行します。

## この環境での確認範囲

CLIの引数、YAML構文、シェル構文を確認。実際のAPI実行は認証設定が必要です。現在のGitHub接続ではSecretsの一覧取得が403となるため、登録済みかどうかも確認できていません。API呼出しの成功やPR自動生成は、設定後の初回実行で確認してください。

公式CLI：https://code.claude.com/docs/en/cli-reference
非対話実行：https://code.claude.com/docs/en/headless
