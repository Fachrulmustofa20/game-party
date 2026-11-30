export function renderPokerDealerHtml(): string {
  return `
    <div id="pk-dealer" class="pk-dealer">
      <div class="pk-dealer-avatar" aria-hidden="true">
        <img src="/images/poker-dealer.jpg" alt="Dealer Poker" class="pk-dealer-photo" />
        <div class="pk-dealer-fly pk-fly-1">🂠</div>
        <div class="pk-dealer-fly pk-fly-2">🂡</div>
      </div>
      <div class="pk-dealer-info">
        <div class="pk-dealer-name">DEALER MEJA</div>
        <div id="pk-dealer-msg" class="pk-dealer-bubble">Siap mengocok kartu!</div>
      </div>
    </div>
  `;
}
