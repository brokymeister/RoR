<script lang="ts">
  let { size }: { size?: number } = $props()
</script>

<span role="img" aria-label="gold" style:font-size={size ? size + 'px' : undefined}>🪙</span>

<style>
  span { line-height:1; justify-self:center }
</style>
