import { PageTitle } from '../components/PageTitle';

function NewsPage() {
  return (
    <>
      <PageTitle>お知らせ・更新履歴</PageTitle>
      <ul>
        <li>2026/12/29 - 乱数特定機能（ベータ版）を追加しました。</li>
        <li>2026/12/29 - 32 bit 浮動小数点誤差を考慮するように修正しました。</li>
        <li>2026/12/29 - バスターチェインの固定ダメージにクラス補正が適用されていた不具合を修正しました。</li>
        <li>2026/02/08 - DTDRが入力できない問題を修正しました。</li>
        <li>2026/02/08 - ターン追加時に前ターンの一部のパラメータを引き継ぐように変更しました。</li>
      </ul>
    </>
  );
}

export default NewsPage;
