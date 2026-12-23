// Muscle groups of the exercise list and what each exercise trains (pictogram name -> [group, muscles, main one first]). Edit here by hand.
// An exercise is listed once, under the area it is in the plan for; mobility and breathing have a group of their own because they do not load a muscle.
export const groups = {
  legs: "Oberschenkel vorn & Gesäß",
  hinge: "Beinrückseite & Gesäß",
  calves: "Waden & Schienbein",
  chest: "Brust",
  shoulders: "Schultern",
  back: "Rücken",
  core: "Bauch & Rumpf",
  mobility: "Aufwärmen & Beweglichkeit",
};

/** Short names for the filter of the exercise list, so that all of them fit on the screen. */
export const shortGroups = {
  legs: "Beine vorn",
  hinge: "Beine hinten",
  calves: "Waden",
  chest: "Brust",
  shoulders: "Schultern",
  back: "Rücken",
  core: "Rumpf",
  mobility: "Mobilität",
};

export default {
  // ---------- Oberschenkel vorn & Gesäß ----------
  "goblet-squat": ["legs", "Oberschenkel vorn, Gesäß, Rumpf"],
  "lh-kniebeuge": ["legs", "Oberschenkel vorn, Gesäß, unterer Rücken"],
  "bulgarian-split-squat": ["legs", "Oberschenkel vorn, Gesäß"],
  "step-up": ["legs", "Oberschenkel vorn, Gesäß"],
  "reverse-lunge": ["legs", "Oberschenkel vorn, Gesäß"],
  "seitausfallschritt": ["legs", "Oberschenkel vorn, Gesäß, Innenseite der Oberschenkel"],
  "box-jump": ["legs", "Oberschenkel vorn, Gesäß, Waden"],
  "squat-jump-landung": ["legs", "Oberschenkel vorn, Gesäß, Waden"],
  // ---------- Beinrückseite & Gesäß ----------
  "rdl-kh": ["hinge", "Beinrückseite, Gesäß, unterer Rücken"],
  "rdl-lh": ["hinge", "Beinrückseite, Gesäß, unterer Rücken"],
  "einbeiniges-rdl": ["hinge", "Beinrückseite, Gesäß, seitliche Hüfte"],
  "einbeiniges-rdl-kg": ["hinge", "Beinrückseite, Gesäß, seitliche Hüfte"],
  "kb-kreuzheben": ["hinge", "Gesäß, Beinrückseite, unterer Rücken"],
  "lh-kreuzheben": ["hinge", "Gesäß, Beinrückseite, gesamter Rücken"],
  "kb-swing": ["hinge", "Gesäß, Beinrückseite, Rumpf"],
  "hip-thrust": ["hinge", "Gesäß, Beinrückseite"],
  "glute-bridge": ["hinge", "Gesäß, Beinrückseite"],
  "einbeinige-glute-bridge": ["hinge", "Gesäß, Beinrückseite, seitliche Hüfte"],
  "hueftabduktion-seitlage": ["hinge", "seitliche Hüfte, Gesäß"],
  "beinbeuger-handtuch": ["hinge", "Beinrückseite, Gesäß"],
  "nordic-curl": ["hinge", "Beinrückseite"],
  // ---------- Waden & Schienbein ----------
  "wadenheben-stehend": ["calves", "große Wade (Gastrocnemius)"],
  "wadenheben-sitzend": ["calves", "tiefe Wade (Soleus)"],
  "wadenheben-boden": ["calves", "große Wade (Gastrocnemius)"],
  "pogo-hops": ["calves", "Waden, Achillessehne, Fuß"],
  "tibialis-wand": ["calves", "Schienbein (vorderer Schienbeinmuskel)"],
  // ---------- Brust ----------
  "bankdruecken": ["chest", "Brust, Trizeps, vordere Schulter"],
  "liegestuetz": ["chest", "Brust, Trizeps, Rumpf"],
  "liegestuetz-fuesse-erhoeht": ["chest", "obere Brust, vordere Schulter, Trizeps"],
  // ---------- Schultern ----------
  "schulterdruecken": ["shoulders", "Schultern, Trizeps, Rumpf"],
  "schulterdruecken-kniend": ["shoulders", "Schultern, Trizeps, seitlicher Rumpf"],
  "pike-liegestuetz": ["shoulders", "Schultern, Trizeps, obere Brust"],
  "aussenrotation-band": ["shoulders", "hintere Schulter, Rotatorenmanschette"],
  // ---------- Rücken ----------
  "klimmzug": ["back", "breiter Rücken (Latissimus), Bizeps"],
  "klimmzug-negativ": ["back", "breiter Rücken (Latissimus), Bizeps"],
  "kh-rudern": ["back", "breiter Rücken (Latissimus), oberer Rücken, Bizeps"],
  "inverted-row": ["back", "oberer Rücken, hintere Schulter, Bizeps"],
  "ytw": ["back", "oberer Rücken, hintere Schulter"],
  "band-pull-apart": ["back", "oberer Rücken, hintere Schulter"],
  "dead-hang": ["back", "Griffkraft, breiter Rücken (Latissimus)"],
  // ---------- Bauch & Rumpf ----------
  "dead-bug": ["core", "gerade und tiefe Bauchmuskeln"],
  "dead-bug-kb": ["core", "gerade und tiefe Bauchmuskeln"],
  "hollow-hold": ["core", "gerade Bauchmuskeln, Hüftbeuger"],
  "ab-rollout": ["core", "gerade Bauchmuskeln, breiter Rücken"],
  "rkc-plank": ["core", "Bauch, Gesäß"],
  "stuetz-armheben": ["core", "Bauch, schräge Bauchmuskeln, Schultern"],
  "seitstuetz": ["core", "schräge Bauchmuskeln, seitliche Hüfte"],
  "copenhagen": ["core", "Innenseite der Oberschenkel (Adduktoren), schräge Bauchmuskeln"],
  "suitcase-carry": ["core", "schräge Bauchmuskeln, Griffkraft, oberer Rücken"],
  "farmers-walk": ["core", "Griffkraft, Rumpf, oberer Rücken"],
  "pallof-press": ["core", "schräge Bauchmuskeln, tiefe Bauchmuskeln"],
  "turkish-get-up": ["core", "ganzer Körper: Rumpf, Schultern, Gesäß"],
  "bird-dog": ["core", "unterer Rücken, Gesäß, Bauch"],
  // ---------- Aufwärmen & Beweglichkeit ----------
  "rudern": ["mobility", "ganzer Körper: Beine, Rücken, Ausdauer"],
  "katze-kuh": ["mobility", "Wirbelsäule, Brustwirbelsäule"],
  "worlds-greatest-stretch": ["mobility", "Hüftbeuger, Brustwirbelsäule"],
  "hueftwechsel": ["mobility", "Hüfte, Gesäß"],
  "knie-zur-wand": ["mobility", "Sprunggelenk, tiefe Wade"],
  "hueftbeuger-stretch": ["mobility", "Hüftbeuger, Oberschenkel vorn"],
  "adduktoren-rockback": ["mobility", "Innenseite der Oberschenkel (Adduktoren), Hüfte"],
  "bws-rolle": ["mobility", "Brustwirbelsäule, Brust"],
  "wadenstretch": ["mobility", "Waden, Achillessehne"],
  "atmung": ["mobility", "Zwerchfell, tiefe Bauchmuskeln"],
};
