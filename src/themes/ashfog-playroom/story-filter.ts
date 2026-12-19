const normalize = (text: string) => text.normalize("NFKC").toLowerCase();

// Keep queries on the current page and in links without losing a fragment or unrelated parameters.
function withFilters(href: string, query: string, topic = "") {
  const url = new URL(href);
  url.searchParams.delete("q");
  url.searchParams.delete("topic");
  if (query) url.searchParams.set("q", query);
  if (topic) url.searchParams.set("topic", topic);
  return url.href;
}

for (const root of document.querySelectorAll<HTMLElement>("[data-play-home], [data-stories]")) {
  const controls = root.querySelector<HTMLElement>("[data-play-controls], [data-shelf-controls]");
  const input = root.querySelector<HTMLInputElement>("[data-play-query], [data-shelf-query]");
  const count = root.querySelector<HTMLElement>("[data-play-count], [data-shelf-count]");
  const fullSearch = root.querySelector<HTMLAnchorElement>("[data-full-search]");
  if (!controls || !input || !count || !fullSearch) continue;

  const archive = root.querySelector<HTMLAnchorElement>("[data-open-shelf]");
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("[data-play-filter]")];
  const select = root.querySelector<HTMLSelectElement>("[data-shelf-category]");
  const empty = root.querySelector<HTMLElement>("[data-shelf-empty]");
  const zh = document.documentElement.lang.startsWith("zh");
  // Index just the story fields. Publication dates, reading time and badges aren't keywords.
  const cards = [...root.querySelectorAll<HTMLElement>("[data-play-card], [data-shelf-post]")].map(card => ({
    card,
    category: card.dataset.playCard ?? card.dataset.shelfPost,
    text: normalize([card.querySelector("h3")?.textContent, card.querySelector("p")?.textContent, card.dataset.keywords].join(" "))
  }));

  const params = new URLSearchParams(location.search);
  input.value = params.get("q") ?? "";
  let topic = params.get("topic") ?? "";
  const available = select
    ? [...select.options].some(option => option.value === topic)
    : buttons.some(button => button.dataset.playFilter === topic);
  if (!available || topic === "all") topic = "";
  if (select) select.value = topic;

  const update = () => {
    const query = input.value.trim();
    const words = normalize(query).split(/\s+/).filter(Boolean);
    let total = 0;
    for (const { card, category, text } of cards) {
      card.hidden = (!!topic && category !== topic) || !words.every(word => text.includes(word));
      if (!card.hidden) total++;
    }
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.playFilter === (topic || "all")));
    }
    if (empty) empty.hidden = total !== 0;
    fullSearch.href = withFilters(fullSearch.href, query);

    if (archive) {
      archive.hidden = !query && !topic;
      archive.href = withFilters(archive.href, query, topic);
      const recent = cards.length;
      if (archive.hidden) {
        count.textContent = zh ? `最近 ${recent} 篇` : `Latest ${recent} ${recent === 1 ? "story" : "stories"}`;
      } else if (total) {
        count.textContent = zh ? `最近 ${recent} 篇中有 ${total} 篇匹配` : `${total} of the latest ${recent} stories`;
      } else {
        count.textContent = zh ? `最近 ${recent} 篇里没有匹配的文章。` : `No matches in the latest ${recent} stories.`;
      }
    } else {
      count.textContent = zh ? `${total} 篇` : `${total} ${total === 1 ? "story" : "stories"}`;
    }

    const href = withFilters(location.href, query, topic);
    if (href !== location.href) history.replaceState(history.state, "", href);
  };

  for (const button of buttons) {
    button.addEventListener("click", () => {
      topic = button.dataset.playFilter === "all" ? "" : button.dataset.playFilter ?? "";
      update();
    });
  }
  select?.addEventListener("change", () => {
    topic = select.value;
    update();
  });
  root.querySelector("[data-shelf-reset]")?.addEventListener("click", () => {
    input.value = "";
    if (select) select.value = "";
    topic = "";
    update();
    input.focus();
  });
  controls.addEventListener("submit", event => event.preventDefault());
  input.addEventListener("input", update);
  controls.hidden = false;
  update();
}
