<script setup lang="ts">
import HelpTip from "./components/HelpTip.vue";
</script>

<template>
  <div class="shell">
    <header class="top">
      <div>
        <p class="kicker">Local viewer</p>
        <h1 class="heading-row">
          RTS Market Analyst
          <HelpTip>
            Weekly snapshots of Steam comps: reviews, price, and store tags. Ingest
            writes from GitHub Actions; this page only reads.
          </HelpTip>
        </h1>
      </div>
      <nav>
        <RouterLink to="/" exact-active-class="active">Overview</RouterLink>
        <RouterLink to="/health" active-class="active">Health</RouterLink>
      </nav>
    </header>
    <main>
      <RouterView />
    </main>
  </div>
</template>
