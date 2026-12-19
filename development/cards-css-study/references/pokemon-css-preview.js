/* Pokémon card CSS preview adapter. Upstream source files and licenses are in references/. */
(() => {
  const effects = [
  {
    "code": "pokemon_swsh_amazing_rare",
    "name": "绚彩星芒",
    "description": "开源卡面 CSS 参考（amazing rare）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "amazing-rare.css",
    "rarity": "amazing rare",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--amazing-rare"
  },
  {
    "code": "pokemon_swsh_cosmos_holo",
    "name": "星云全息",
    "description": "开源卡面 CSS 参考（rare holo cosmos）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "cosmos-holo.css",
    "rarity": "rare holo cosmos",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--cosmos-holo"
  },
  {
    "code": "pokemon_swsh_radiant_holo",
    "name": "炫光全息",
    "description": "开源卡面 CSS 参考（radiant rare）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "radiant-holo.css",
    "rarity": "radiant rare",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--radiant-holo"
  },
  {
    "code": "pokemon_swsh_rainbow_alt",
    "name": "彩虹流光",
    "description": "开源卡面 CSS 参考（rare rainbow alt）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "rainbow-alt.css",
    "rarity": "rare rainbow alt",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--rainbow-alt"
  },
  {
    "code": "pokemon_swsh_rainbow_holo",
    "name": "彩虹全息",
    "description": "开源卡面 CSS 参考（rare rainbow）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "rainbow-holo.css",
    "rarity": "rare rainbow",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--rainbow-holo"
  },
  {
    "code": "pokemon_swsh_regular_holo",
    "name": "柔光全息",
    "description": "开源卡面 CSS 参考（rare holo）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "regular-holo.css",
    "rarity": "rare holo",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--regular-holo"
  },
  {
    "code": "pokemon_swsh_reverse_holo",
    "name": "逆光全息",
    "description": "开源卡面 CSS 参考（reverse holo）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "reverse-holo.css",
    "rarity": "reverse holo",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--reverse-holo"
  },
  {
    "code": "pokemon_swsh_secret_rare",
    "name": "秘彩全息",
    "description": "开源卡面 CSS 参考（rare secret）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "secret-rare.css",
    "rarity": "rare secret",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--secret-rare"
  },
  {
    "code": "pokemon_swsh_shiny_rare",
    "name": "幻彩闪耀",
    "description": "开源卡面 CSS 参考（rare shiny）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "shiny-rare.css",
    "rarity": "rare shiny",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--shiny-rare"
  },
  {
    "code": "pokemon_swsh_shiny_v",
    "name": "幻彩微闪",
    "description": "开源卡面 CSS 参考（rare shiny v）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "shiny-v.css",
    "rarity": "rare shiny v",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--shiny-v"
  },
  {
    "code": "pokemon_swsh_shiny_vmax",
    "name": "幻彩满幅",
    "description": "开源卡面 CSS 参考（rare shiny vmax）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "shiny-vmax.css",
    "rarity": "rare shiny vmax",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--shiny-vmax"
  },
  {
    "code": "pokemon_swsh_swsh_pikachu",
    "name": "金辉星芒",
    "description": "开源卡面 CSS 参考（rare secret）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "swsh-pikachu.css",
    "rarity": "rare secret",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--swsh-pikachu"
  },
  {
    "code": "pokemon_swsh_trainer_full_art",
    "name": "柔辉全幅",
    "description": "开源卡面 CSS 参考（rare ultra）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "trainer-full-art.css",
    "rarity": "rare ultra",
    "supertype": "trainer",
    "subtypes": "supporter",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--trainer-full-art"
  },
  {
    "code": "pokemon_swsh_trainer_gallery_holo",
    "name": "画廊流光",
    "description": "开源卡面 CSS 参考（trainer gallery rare holo）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "trainer-gallery-holo.css",
    "rarity": "trainer gallery rare holo",
    "supertype": "trainer",
    "subtypes": "supporter",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--trainer-gallery-holo"
  },
  {
    "code": "pokemon_swsh_trainer_gallery_secret_rare",
    "name": "画廊秘彩",
    "description": "开源卡面 CSS 参考（rare secret）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "trainer-gallery-secret-rare.css",
    "rarity": "rare secret",
    "supertype": "trainer",
    "subtypes": "supporter",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--trainer-gallery-secret-rare"
  },
  {
    "code": "pokemon_swsh_trainer_gallery_v_max",
    "name": "画廊虹辉",
    "description": "开源卡面 CSS 参考（rare holo vmax）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "trainer-gallery-v-max.css",
    "rarity": "rare holo vmax",
    "supertype": "trainer",
    "subtypes": "supporter",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--trainer-gallery-v-max"
  },
  {
    "code": "pokemon_swsh_trainer_gallery_v_regular",
    "name": "画廊微光",
    "description": "开源卡面 CSS 参考（rare holo v）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "trainer-gallery-v-regular.css",
    "rarity": "rare holo v",
    "supertype": "trainer",
    "subtypes": "supporter",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--trainer-gallery-v-regular"
  },
  {
    "code": "pokemon_swsh_v_full_art",
    "name": "织纹全幅",
    "description": "开源卡面 CSS 参考（rare ultra）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "v-full-art.css",
    "rarity": "rare ultra",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--v-full-art"
  },
  {
    "code": "pokemon_swsh_v_max",
    "name": "绚彩满幅",
    "description": "开源卡面 CSS 参考（rare holo vmax）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "v-max.css",
    "rarity": "rare holo vmax",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--v-max"
  },
  {
    "code": "pokemon_swsh_v_regular",
    "name": "斜纹流光",
    "description": "开源卡面 CSS 参考（rare holo v）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "v-regular.css",
    "rarity": "rare holo v",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--v-regular"
  },
  {
    "code": "pokemon_swsh_v_star",
    "name": "星辉流光",
    "description": "开源卡面 CSS 参考（rare holo vstar）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "swsh",
    "pokemonFile": "v-star.css",
    "rarity": "rare holo vstar",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-swsh",
    "cssClass": "pokemon-css-swsh--v-star"
  },
  {
    "code": "pokemon_p151_ex_full_art",
    "name": "晶纹全幅",
    "description": "开源卡面 CSS 参考（ultra rare）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "p151",
    "pokemonFile": "ex-full-art.css",
    "rarity": "ultra rare",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-151",
    "cssClass": "pokemon-css-151--ex-full-art"
  },
  {
    "code": "pokemon_p151_ex_regular",
    "name": "晶辉全息",
    "description": "开源卡面 CSS 参考（double rare）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "p151",
    "pokemonFile": "ex-regular.css",
    "rarity": "double rare",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-151",
    "cssClass": "pokemon-css-151--ex-regular"
  },
  {
    "code": "pokemon_p151_ex_special_illustration_rare",
    "name": "秘绘晶彩",
    "description": "开源卡面 CSS 参考（special illustration rare）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "p151",
    "pokemonFile": "ex-special-illustration-rare.css",
    "rarity": "special illustration rare",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-151",
    "cssClass": "pokemon-css-151--ex-special-illustration-rare"
  },
  {
    "code": "pokemon_p151_hyper_rare",
    "name": "极彩金辉",
    "description": "开源卡面 CSS 参考（hyper rare）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "p151",
    "pokemonFile": "hyper-rare.css",
    "rarity": "hyper rare",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-151",
    "cssClass": "pokemon-css-151--hyper-rare"
  },
  {
    "code": "pokemon_p151_illustration_rare",
    "name": "绘影流光",
    "description": "开源卡面 CSS 参考（illustration rare）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "p151",
    "pokemonFile": "illustration-rare.css",
    "rarity": "illustration rare",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-151",
    "cssClass": "pokemon-css-151--illustration-rare"
  },
  {
    "code": "pokemon_p151_poke_ball_holo",
    "name": "圆纹全息",
    "description": "开源卡面 CSS 参考（pokeball holo）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "p151",
    "pokemonFile": "poke-ball-holo.css",
    "rarity": "pokeball holo",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-151",
    "cssClass": "pokemon-css-151--poke-ball-holo"
  },
  {
    "code": "pokemon_p151_radiant_holo",
    "name": "晶格炫光",
    "description": "开源卡面 CSS 参考（radiant rare）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "p151",
    "pokemonFile": "radiant-holo.css",
    "rarity": "radiant rare",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-151",
    "cssClass": "pokemon-css-151--radiant-holo"
  },
  {
    "code": "pokemon_p151_rainbow_alt",
    "name": "斜彩虹光",
    "description": "开源卡面 CSS 参考（rare rainbow alt）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "p151",
    "pokemonFile": "rainbow-alt.css",
    "rarity": "rare rainbow alt",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-151",
    "cssClass": "pokemon-css-151--rainbow-alt"
  },
  {
    "code": "pokemon_p151_regular_holo",
    "name": "清辉全息",
    "description": "开源卡面 CSS 参考（rare holo）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "p151",
    "pokemonFile": "regular-holo.css",
    "rarity": "rare holo",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-151",
    "cssClass": "pokemon-css-151--regular-holo"
  },
  {
    "code": "pokemon_p151_reverse_holo",
    "name": "逆彩全息",
    "description": "开源卡面 CSS 参考（reverse holo）。使用当前研究器中的 NIKKE 卡图展示效果层。",
    "reference": true,
    "pokemonProject": "p151",
    "pokemonFile": "reverse-holo.css",
    "rarity": "reverse holo",
    "supertype": "pokemon",
    "subtypes": "stage 1",
    "projectClass": "pokemon-css-151",
    "cssClass": "pokemon-css-151--reverse-holo"
  }
];
  function attach(card, effect) {
    if (!card?.element || !effect?.pokemonProject) return card;
    const root = card.element;
    const front = root.querySelector(".holo-card__front");
    if (!front) return card;
    root.classList.add("card", "interactive", "pokemon-css-full-bleed", effect.projectClass, effect.cssClass);
    root.dataset.rarity = effect.rarity;
    root.dataset.supertype = effect.supertype;
    root.dataset.subtypes = effect.subtypes;
    root.querySelector(".holo-card__translater")?.classList.add("card__translater");
    root.querySelector(".holo-card__rotator")?.classList.add("card__rotator");
    front.classList.add("card__front");
    root.querySelector(".holo-card__image")?.classList.add("card__image");
    root.querySelector(".holo-card__shine")?.classList.add("card__shine");
    const glare = root.querySelector(".holo-card__glare");
    glare?.classList.add("card__glare");
    if (!front.querySelector(".card__glitter")) {
      const glitter = document.createElement("div");
      glitter.className = "card__glitter";
      glitter.setAttribute("aria-hidden", "true");
      front.insertBefore(glitter, glare || null);
    }
    if (!front.querySelector(".card__glare2")) {
      const glare2 = document.createElement("div");
      glare2.className = "card__glare2";
      glare2.setAttribute("aria-hidden", "true");
      if (glare?.nextSibling) front.insertBefore(glare2, glare.nextSibling);
      else front.append(glare2);
    }
    return card;
  }
  window.NikkePokemonCssPreview = { effects, attach };
})();
