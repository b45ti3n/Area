<script lang="ts">
  import { Select, Label } from "flowbite-svelte";

  let selected = $state("");

  const countries = [
    { value: "us", name: "United States" },
    { value: "ca", name: "Canada" },
    { value: "de", name: "Germany" },
    { value: "fr", name: "France", disabled: true }
  ];
</script>

<main class="p-6 max-w-sm">
  <Label>
    Select an option
    <Select class="mt-2" items={countries} bind:value={selected} />
  </Label>

  <p class="mt-4">You picked: {selected || "nothing yet"}</p>
</main>