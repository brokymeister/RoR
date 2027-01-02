<script lang="ts">
  import { onMount } from 'svelte'
  import { rewardGuide } from '../data/playGuide'
  import PixelSprite from './PixelSprite.svelte'

  let { close }: { close: () => void } = $props()
  let dialog: HTMLDialogElement

  onMount(() => dialog.showModal())
</script>

<dialog bind:this={dialog} onclose={close} aria-labelledby="guide-title">
  <div class="top">
    <h2 id="guide-title">How to Play</h2>
    <button class="close" aria-label="Close guide" onclick={() => dialog.close()}>×</button>
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (Allow keyboard scrolling of the guide.) -->
  <div class="content" tabindex="0" role="region" aria-label="Guide content">
    <section>
      <h3>What is The Gaming Gauntlet?</h3>
      <p><strong>The Gaming Gauntlet (GG)</strong> is a tool that combines your favorite games into one roguelike run. Your goal is to earn as many points as possible by completing objectives across all the games in your run.</p>
      <p>Choose the games you want to play and the number of stages in your run. Each stage, GG randomly selects a game and gives you objectives for that game.</p>
      <p>Play each game according to its rules while completing objectives, then come back to record your score.</p>
    </section>

    <section>
      <h3>Objectives &amp; Scoring</h3>
      <p>Each stage starts with one <strong>primary objective</strong> and two <strong>secondary objectives</strong>. Complete these objectives during your run to earn points. Harder objectives earn more points.</p>
      <table aria-label="Base points by objective difficulty">
        <thead>
          <tr><th scope="col">Base points</th><th scope="col">Easy</th><th scope="col">Normal</th><th scope="col">Hard</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">Primary objective</th><td>50</td><td>100</td><td>150</td></tr>
          <tr><th scope="row">Secondary objective</th><td>25</td><td>50</td><td>75</td></tr>
        </tbody>
      </table>
      <p>Failing the primary objective reduces the points you earn from secondary objectives, so always prioritize completing it!</p>
    </section>

    <section>
      <h3>Run Mechanics</h3>
      <p>In Standard Mode, you'll collect items and relics that give you an advantage and make every run unique.</p>
      <p>Start your run by choosing 1 of 3 relics. Receive rewards between stages and visit the Shop to purchase items. You may also encounter blessings and curses that make your run easier or harder.</p>
      <p>Learn about each mechanic specifically below.</p>
      <div class="rewards">
        {#each rewardGuide as reward}
          <div class="reward">
            <PixelSprite path={reward.icon} size="34px" />
            <div>
              <strong>{reward.name}</strong>
              <p>{reward.description}</p>
            </div>
          </div>
        {/each}
      </div>
    </section>

    <section>
      <h3>Other Questions</h3>
      <div class="questions">
        <div>
          <h4>Where do I play the games?</h4>
          <p>Play each game through its usual platform or launcher. GG does not provide access to the games, it is simply a tool to enjoy the games you already own.</p>
        </div>
        <div>
          <h4>What is Ascension?</h4>
          <p>Ascension increases the difficulty of your run in exchange for a higher score multiplier.</p>
        </div>
        <div>
          <h4>What is Stripped Mode?</h4>
          <p>Stripped Mode removes relics, items, and the Shop, allowing you to focus solely on objectives.</p>
        </div>
        <div>
          <h4>Can I customize my games?</h4>
          <p>You can adjust individual game settings, including difficulty and which characters can appear in your run.</p>
        </div>
        <div>
          <h4>Where is my run saved?</h4>
          <p>Your runs are saved locally in your browser. Open <strong>Records</strong> to track your overall performance and view past runs in the <strong>Run History</strong> tab.</p>
        </div>
      </div>
    </section>
  </div>
</dialog>

<style>
  dialog {
    width:min(800px,96vw); height:min(800px,94dvh); max-height:96dvh; max-width:96vw;
    padding:0; overflow:hidden; border-radius:16px; border:1px solid #8773a7;
    color:#fff6df; background:#141326; overflow-wrap:anywhere;
    --pad:clamp(14px,4vw,30px);
  }
  dialog[open] { display:flex; flex-direction:column; animation:arrive .28s ease-out }
  dialog::backdrop {
    background:rgb(15 12 24 / 96%);
    transition:background-color .25s ease-in-out;
  }
  @starting-style {
    dialog[open]::backdrop { background-color:rgb(15 12 24 / 0%) }
  }
  .top { display:flex; align-items:center; gap:12px; justify-content:space-between }
  .top { padding:12px var(--pad) 4px }
  h2 { margin:0 auto 0 0; font:700 24px Georgia,serif }
  .close { font-size:28px; line-height:1; width:40px; height:40px; color:#d8cbea; border-radius:8px }
  .content { overflow-y:auto; overscroll-behavior:contain; flex:1; scrollbar-color:#76628e transparent;
    scrollbar-width:thin; padding:16px var(--pad) }
  .content section { gap:12px }
  .content section + section { margin-top:28px }
  h3 { margin:0; font:700 clamp(24px,4vw,34px)/1.13 Georgia,serif; letter-spacing:-.025em }
  p { color:#ddd6ed; margin:0; line-height:1.55 }
  strong { color:#fff6df }
  thead, .reward { background:#211e35 }
  table { width:100%; border-spacing:0; border:1px solid #493e61; border-radius:8px; overflow:hidden; font-size:clamp(13px, 3vw, 16px) }
  th, td { padding:7px clamp(4px, 1.5vw, 14px); text-align:center }
  th:first-child { text-align:left }
  thead { color:#ffd276 }
  tbody th { font-weight:600 }
  tbody tr + tr > * { border-top:1px solid #403953 }
  .questions, .rewards { display:grid; gap:12px }
  .questions { gap:18px }
  .questions h4 { margin:0; font-size:inherit; line-height:1.2 }
  .questions p { font-size:15px; line-height:1.45 }
  .rewards { grid-template-columns:repeat(2,minmax(0,1fr)) }
  .reward { display:grid; grid-template-columns:34px 1fr; align-items:center; gap:10px; padding:10px 12px; border:1px solid #493e61; border-radius:9px }
  .reward p { font-size:14px; line-height:1.4 }

  @media(max-width:620px) {
    .top { padding-top:6px }
    .content { font-size:15px }
    .rewards { grid-template-columns:1fr; gap:8px }
  }
</style>
