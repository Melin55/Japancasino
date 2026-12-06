# JCS はじめてのディーラー体験

登録・APIキー不要の、ブラウザで動くブラックジャックのディーラー体験です。お手本1回と練習3回で、配布・追加カードの判断・勝敗・チップ精算を体験できます。学校の公式監修は未実施です。

## 起動

Python 3で静的ファイルを配信します。Node.js 22以降があればテストも実行できます。依存パッケージのインストールは不要です。

```sh
python3 -m http.server 3000 --bind 0.0.0.0 --directory public
```

`http://localhost:3000/dealer/` を開いてください。ファイルを直接ダブルクリックする `file://` ではES Modulesと保存機能が正常に動きません。

```sh
curl --fail http://127.0.0.1:3000/dealer/
node --test
```

## 構成とURL

- `/dealer/`：トップページ（`/` も同じ内容）
- `/dealer/blackjack/`：体験の説明
- `/dealer/blackjack/play/`：お手本・練習・再開
- `/dealer/blackjack/result/`：最後の体験結果
- `/dealer/guide/blackjack/`：ルール
- `/dealer/faq/`：よくある質問
- `/dealer/privacy/`：保存データと削除
- `/dealer/terms/`：利用条件

`public/` 全体を静的ホスティングのルートに配置します。各URLにindex.htmlがあるため、SPA用のリライトルールは不要です。パスを変更する場合は、app.jsのBASEとHTML内のアセットURL・各ディレクトリを合わせて変更してください。

`public/dealer/assets/engine.js` はDOMから独立したルール・状態遷移です。`app.js` は画面と保存、`style.css` はレスポンシブ表示です。状態はイベント履歴から再構成し、保存内容の版・期限・遷移を検証します。同じブラウザの別タブで変更が発生したときは再読込を案内します。

途中経過は開始から24時間、最後の結果は完了から7日間有効です。期限切れのデータは次回アクセスで削除。保存不可の場合はメモリ内で継続します。送信先API・解析タグ・外部フォント・課金・会員登録はありません。

## 検証と残件

24件のドメインテストでAの点数、S17、ナチュラル、勝敗、追加払い、チップ組み合わせ、完走、ヒントと誤答の採点、再開と期限、不正・古いイベントを検証します。実施した画面確認は `docs/04-implementation-status.md` に記載しています。

初期要件は `docs/01-strategy-design-urls.md`、`docs/02-game-engine-and-acceptance.md`、Claude向け指示は `docs/03-claude-code-handoff.md` に保存。現実装は依存不要のHTML/CSS/ES Modulesを採用しました。Next.js/TypeScriptへの移行や将来拡張は必須ではありません。

本番一般公開前には、運営主体・正式名称の確認、学校によるルールと表現の監修、実機Safari/Androidとスクリーンリーダーの検証が必要です。学校への申込は外部公式ページで行い、この試作版では予約完了を計測しません。

## 共同作業

作業ブランチからPRを作成し、確認結果と残件を記載してください。秘密情報・`.env`・ローカルログはコミットしません。
