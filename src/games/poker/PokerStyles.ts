export const POKER_CSS = `
.pk-stage {
  position: relative;
  width: 100%;
  height: 100%;
  background: radial-gradient(circle at 50% 40%, #0e2a23 0%, #060e16 78%);
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  font-family: 'Inter', system-ui, sans-serif;
}

.pk-topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px 18px;
  background: rgba(6, 12, 22, 0.78);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  z-index: 10;
}

.pk-main {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 270px;
  gap: 16px;
  padding: 16px 20px;
}

.pk-table-area {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.pk-felt {
  width: clamp(360px, 56%, 640px);
  margin-top: 34px;
  padding: 22px 26px;
  border-radius: 999px;
  background: radial-gradient(ellipse at center, #146b4b 0%, #0b4631 72%, #072e20 100%);
  border: 10px solid #3f2718;
  box-shadow: inset 0 0 40px rgba(0, 0, 0, 0.45), 0 22px 55px rgba(0, 0, 0, 0.65);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  z-index: 2;
}

.pk-dealer {
  position: absolute;
  top: 4px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 7;
  display: inline-flex;
  align-items: center;
  gap: 14px;
  padding: 6px 16px 6px 8px;
  border-radius: 16px;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(250, 204, 21, 0.36);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.5);
}

.pk-dealer-avatar {
  position: relative;
  width: clamp(132px, 14vw, 172px);
  height: clamp(86px, 9.5vw, 114px);
  border-radius: 12px;
  overflow: hidden;
  border: 2px solid rgba(250, 204, 21, 0.55);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.5);
  flex-shrink: 0;
  animation: pk-dealer-idle 2.8s ease-in-out infinite;
}

.pk-dealer-photo {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 12%;
  display: block;
}

.pk-deal-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 8;
  overflow: hidden;
}

.pk-flying-deal-card {
  position: absolute;
  left: 50%;
  top: 13%;
  width: 30px;
  height: 42px;
  margin-left: -15px;
  margin-top: -21px;
  border-radius: 6px;
  background: linear-gradient(135deg, #1e3a8a, #0f172a);
  border: 1.5px solid #e2e8f0;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.75);
  font-size: 13px;
  font-weight: 900;
  will-change: transform, opacity;
}

.pk-dealer-fly {
  position: absolute;
  left: 50%;
  top: 50%;
  font-size: 20px;
  line-height: 1;
  pointer-events: none;
  opacity: 0;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.8);
}

.pk-dealer.shuffling .pk-dealer-photo {
  animation: pk-shuffle-photo 0.28s ease-in-out infinite alternate;
}

.pk-dealer-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.pk-dealer-name {
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.08em;
  color: #fde047;
}

.pk-dealer-bubble {
  font-size: 13px;
  font-weight: 800;
  color: #f8fafc;
}

@keyframes pk-shuffle-photo {
  0% { transform: scale(1.02) translateX(-2px); }
  100% { transform: scale(1.05) translateX(2px); }
}

.pk-dealer.shuffling .pk-dealer-hand-left {
  animation: pk-shuffle-left 0.28s ease-in-out infinite alternate;
  transform-origin: 38px 76px;
}

.pk-dealer.shuffling .pk-dealer-hand-right {
  animation: pk-shuffle-right 0.28s ease-in-out infinite alternate;
  transform-origin: 102px 76px;
}

.pk-dealer.shuffling .pk-fly-1 {
  opacity: 1;
  animation: pk-fly-arc-1 0.36s ease-in-out infinite;
}

.pk-dealer.shuffling .pk-fly-2 {
  opacity: 1;
  animation: pk-fly-arc-2 0.36s ease-in-out 0.18s infinite;
}

@keyframes pk-dealer-idle {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-2px); }
}

@keyframes pk-shuffle-left {
  0% { transform: translate(0, 0) rotate(0deg); }
  100% { transform: translate(12px, -5px) rotate(14deg); }
}

@keyframes pk-shuffle-right {
  0% { transform: translate(0, 0) rotate(0deg); }
  100% { transform: translate(-12px, -5px) rotate(-14deg); }
}

@keyframes pk-fly-arc-1 {
  0% { transform: translate(-22px, 4px) rotate(-18deg); opacity: 0.2; }
  50% { transform: translate(0px, -16px) rotate(0deg); opacity: 1; }
  100% { transform: translate(22px, 4px) rotate(18deg); opacity: 0.2; }
}

@keyframes pk-fly-arc-2 {
  0% { transform: translate(22px, 4px) rotate(18deg); opacity: 0.2; }
  50% { transform: translate(0px, -14px) rotate(0deg); opacity: 1; }
  100% { transform: translate(-22px, 4px) rotate(-18deg); opacity: 0.2; }
}

.pk-pot-pill {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 7px 18px;
  border-radius: 999px;
  background: rgba(6, 12, 22, 0.78);
  border: 1px solid rgba(250, 204, 21, 0.5);
  font-size: 16px;
  font-weight: 900;
  color: #fde047;
}

.pk-chip-stack {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
}

.pk-chip-layer {
  display: inline-flex;
  align-items: center;
  position: relative;
}

.pk-chip-value {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #fde047;
  font-weight: 800;
}

.pk-community-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 88px;
}

.pk-card {
  width: 60px;
  height: 86px;
  border-radius: 10px;
  background: #ffffff;
  color: #0f172a;
  border: 2px solid #e2e8f0;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.45);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-weight: 900;
  line-height: 1;
}

.pk-card.red {
  color: #dc2626;
}

.pk-card.back {
  background: linear-gradient(135deg, #1e3a8a, #0f172a);
  border-color: rgba(148, 163, 184, 0.45);
  color: rgba(255, 255, 255, 0.45);
  font-size: 20px;
}

.pk-card.empty {
  background: rgba(255, 255, 255, 0.08);
  border: 2px dashed rgba(255, 255, 255, 0.2);
  box-shadow: none;
}

.pk-card-rank {
  font-size: 20px;
}

.pk-card-suit {
  font-size: 22px;
  margin-top: 2px;
}

.pk-seats-grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 6;
}

.pk-seat {
  position: absolute;
  transform: translate(-50%, -50%);
  width: clamp(138px, 13.5vw, 172px);
  pointer-events: auto;
  background: rgba(11, 17, 32, 0.92);
  border: 2px solid rgba(148, 163, 184, 0.25);
  border-radius: 14px;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.5);
  transition: border-color 0.15s ease, transform 0.15s ease;
}

.pk-seat.turn {
  border-color: #facc15;
  box-shadow: 0 0 22px rgba(250, 204, 21, 0.38);
  transform: translate(-50%, -50%) scale(1.04);
}

.pk-seat.winner {
  border-color: #fde047;
  background: linear-gradient(160deg, rgba(16, 185, 129, 0.34), rgba(11, 17, 32, 0.96));
  box-shadow: 0 0 30px rgba(250, 204, 21, 0.72);
  transform: translate(-50%, -50%) scale(1.08);
  z-index: 9;
}

.pk-badge.winner {
  background: linear-gradient(135deg, #facc15, #f59e0b);
  color: #0f172a;
}

.pk-banner-winner {
  padding: 8px 18px;
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(234, 179, 8, 0.26), rgba(16, 185, 129, 0.3));
  border: 2px solid #fde047;
  color: #fef08a !important;
  font-size: 16px !important;
  font-weight: 900 !important;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
}

.pk-seat.folded {
  opacity: 0.48;
}

.pk-seat.out {
  opacity: 0.35;
  filter: grayscale(0.8);
}

.pk-seat-top {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 800;
}

.pk-seat-badges {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.pk-badge {
  font-size: 10px;
  font-weight: 900;
  padding: 2px 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
}

.pk-badge.dealer {
  background: #facc15;
  color: #0f172a;
}

.pk-badge.allin {
  background: #ef4444;
  color: #fff;
}

.pk-mini-cards {
  display: flex;
  gap: 6px;
}

.pk-mini-card {
  width: 34px;
  height: 46px;
  border-radius: 6px;
  background: #fff;
  color: #0f172a;
  font-size: 12px;
  font-weight: 900;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.pk-mini-card.red {
  color: #dc2626;
}

.pk-mini-card.back {
  background: linear-gradient(135deg, #1e3a8a, #0f172a);
  border: 1px solid rgba(148, 163, 184, 0.45);
  color: rgba(255, 255, 255, 0.5);
}

.pk-sidebar {
  background: rgba(11, 17, 32, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
}

.pk-log {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12px;
  color: #cbd5e1;
}

.pk-log-item {
  padding: 6px 8px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
}

/* Mobile Controller */
.pk-ctrl {
  display: grid;
  grid-template-columns: 1.05fr 0.9fr 1.35fr;
  align-items: stretch;
  gap: 10px;
  padding: 8px;
  width: 100%;
  height: 100%;
  min-height: 100%;
  background: radial-gradient(circle at 50% 25%, #0e2a23 0%, #070b14 80%);
}

.pk-ctrl-panel {
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.22);
  border-radius: 16px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  height: 100%;
  min-width: 0;
  min-height: 0;
}

.pk-ctrl-cards {
  display: flex;
  gap: 12px;
  justify-content: center;
  align-items: center;
  flex: 1;
  margin: 4px 0;
}

.pk-ctrl-card {
  width: clamp(72px, 10vw, 94px);
  height: clamp(104px, 26vh, 134px);
  border-radius: 12px;
  background: #ffffff;
  color: #0f172a;
  border: 2px solid #cbd5e1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-weight: 900;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.5);
}

.pk-ctrl-card .pk-card-rank {
  font-size: clamp(22px, 3vw, 28px);
}

.pk-ctrl-card .pk-card-suit {
  font-size: clamp(24px, 3.2vw, 30px);
}

.pk-ctrl-card.red {
  color: #dc2626;
}

.pk-ctrl-card.hidden {
  background: linear-gradient(135deg, #1e3a8a, #0f172a);
  color: rgba(255, 255, 255, 0.55);
  border-color: rgba(148, 163, 184, 0.4);
  font-size: 28px;
}

.pk-ctrl-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  gap: 10px;
  width: 100%;
  height: 100%;
  flex: 1;
}

.pk-action-btn {
  width: 100%;
  height: 100%;
  min-height: 64px;
  border: none;
  border-radius: 16px;
  font-weight: 900;
  font-size: clamp(16px, 2.5vw, 22px);
  color: #fff;
  cursor: pointer;
  padding: 12px 10px;
  transition: transform 0.1s ease, opacity 0.15s ease;
}

.pk-action-btn:active:not(:disabled) {
  transform: scale(0.97);
}

.pk-action-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.pk-action-btn.call {
  background: linear-gradient(180deg, #22c55e, #15803d);
}

.pk-action-btn.raise {
  background: linear-gradient(180deg, #f59e0b, #b45309);
}

.pk-action-btn.allin {
  background: linear-gradient(180deg, #8b5cf6, #6d28d9);
}

.pk-action-btn.fold {
  background: linear-gradient(180deg, #ef4444, #991b1b);
}
`;
