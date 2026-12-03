<?xml version="1.0" encoding="UTF-8"?>
<!--
  Rumi's pronunciation list. It lives here and, as a copy, on the ElevenLabs voice account;
  pronunciation/rumi-es.json holds the account copy's id and version. Change it here, then run
  `npm run rumi:11:pronounce`, which pushes it to the account as a new version.

  Every alphabet line says the letter's name and then the letter itself ("eñe. Ñ de niña").
  Each rule below locks how the lone capital is read: it is swapped for the name the same line
  already says, so the voice cannot read Ñ as "N" or R as "ere" on a later recording.

  Alias rules only: Rumi records on eleven_multilingual_v2, which ignores phoneme rules. An alias
  matches a whole word, case-sensitively, so it cannot fix the sound of ñ or rr inside a word.

  Not listed: A, I and K. Each capital also stands alone elsewhere in what Rumi records
  ("A comer", "I" in 38 English cues, "K-pop"), and a rule would change those lines too.
  A and I need none: the name is the letter's own sound.
-->
<lexicon version="1.0"
      xmlns="http://www.w3.org/2005/01/pronunciation-lexicon"
      alphabet="ipa" xml:lang="es-ES">
  <lexeme><grapheme>B</grapheme><alias>be</alias></lexeme>
  <lexeme><grapheme>C</grapheme><alias>ce</alias></lexeme>
  <lexeme><grapheme>D</grapheme><alias>de</alias></lexeme>
  <lexeme><grapheme>E</grapheme><alias>e</alias></lexeme>
  <lexeme><grapheme>F</grapheme><alias>efe</alias></lexeme>
  <lexeme><grapheme>G</grapheme><alias>ge</alias></lexeme>
  <lexeme><grapheme>H</grapheme><alias>hache</alias></lexeme>
  <lexeme><grapheme>J</grapheme><alias>jota</alias></lexeme>
  <lexeme><grapheme>L</grapheme><alias>ele</alias></lexeme>
  <lexeme><grapheme>M</grapheme><alias>eme</alias></lexeme>
  <lexeme><grapheme>N</grapheme><alias>ene</alias></lexeme>
  <lexeme><grapheme>Ñ</grapheme><alias>eñe</alias></lexeme>
  <lexeme><grapheme>O</grapheme><alias>o</alias></lexeme>
  <lexeme><grapheme>P</grapheme><alias>pe</alias></lexeme>
  <lexeme><grapheme>Q</grapheme><alias>cu</alias></lexeme>
  <lexeme><grapheme>R</grapheme><alias>erre</alias></lexeme>
  <lexeme><grapheme>S</grapheme><alias>ese</alias></lexeme>
  <lexeme><grapheme>T</grapheme><alias>te</alias></lexeme>
  <lexeme><grapheme>U</grapheme><alias>u</alias></lexeme>
  <lexeme><grapheme>V</grapheme><alias>uve</alias></lexeme>
  <lexeme><grapheme>W</grapheme><alias>uve doble</alias></lexeme>
  <lexeme><grapheme>X</grapheme><alias>equis</alias></lexeme>
  <lexeme><grapheme>Y</grapheme><alias>i griega</alias></lexeme>
  <lexeme><grapheme>Z</grapheme><alias>zeta</alias></lexeme>
</lexicon>
