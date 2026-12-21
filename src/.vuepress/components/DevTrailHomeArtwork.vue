<script setup lang="ts">
defineProps<{ topic: string }>()
</script>

<template>
  <svg class="trail-art" viewBox="0 0 320 174" fill="none" aria-hidden="true">
    <g v-if="topic === 'foundation'">
      <g class="trail-art__line" stroke-dasharray="3 5">
        <path d="M51 66v51m112 30v20m104-88v37m-76-100h84"/>
      </g>
      <g class="trail-art__plane">
        <path d="m48 116 111-31 110 31-109 33z"/>
        <path d="m48 94 111-31 110 31-109 33z"/>
        <path d="m48 71 111-31 110 31-109 33z"/>
      </g>
      <path class="trail-art__accent" d="m48 49 111-31 110 31-109 33z"/>
      <path class="trail-art__bright" d="m126 47 33-9 33 9-33 10z"/>
      <g class="trail-art__line">
        <path d="M160 82v38m-5-5 5 5 5-5M55 144h42m-6-4 6 4-6 4"/>
        <path d="m232 60 24-7m-24 29 24-7m-24 30 24-7"/>
        <circle cx="276" cy="16" r="3"/>
      </g>
      <rect class="trail-art__marker" x="122" y="141" width="17" height="7" rx="3.5"/>
      <rect class="trail-art__marker" x="101" y="141" width="15" height="7" rx="3.5"/>
    </g>

    <g v-else-if="topic === 'algorithms'">
      <path class="trail-art__line" d="m138 30-55 39m63-39 55 39M77 79l-30 35m36-35 30 35m84-35-30 35m36-35 30 35"/>
      <path class="trail-art__line" stroke-dasharray="3 5" d="M47 114h186m-29-44 53-25 21 54-45 15"/>
      <g class="trail-art__plane">
        <circle cx="80" cy="72" r="12"/>
        <circle cx="200" cy="72" r="12"/>
        <circle cx="46" cy="116" r="8"/>
        <circle cx="112" cy="116" r="8"/>
        <circle cx="166" cy="116" r="8"/>
        <circle cx="232" cy="116" r="8"/>
        <circle cx="257" cy="45" r="6"/>
        <circle cx="278" cy="99" r="6"/>
        <rect x="56" y="140" width="169" height="22" rx="5"/>
      </g>
      <circle class="trail-art__accent" cx="142" cy="27" r="16"/>
      <path class="trail-art__line" d="M90 140v22m34-22v22m34-22v22m34-22v22"/>
      <circle class="trail-art__marker" cx="141" cy="151" r="4"/>
      <circle class="trail-art__marker" cx="142" cy="27" r="4"/>
    </g>

    <g v-else-if="topic === 'architecture'">
      <g class="trail-art__line">
        <path d="M34 88h51m54 0h39m0-50v99m0-99h33m-33 50h33m-33 49h33m49-49h36"/>
        <path d="m76 84 6 4-6 4m90-8 6 4-6 4m31-58 6 4-6 4m0 92 6 4-6 4"/>
        <path stroke-dasharray="3 5" d="M236 55v15m0 35v15M19 156h282"/>
      </g>
      <circle class="trail-art__accent" cx="26" cy="88" r="12"/>
      <rect class="trail-art__accent" x="86" y="63" width="53" height="50" rx="12"/>
      <g class="trail-art__plane">
        <rect x="211" y="22" width="49" height="32" rx="8"/>
        <rect x="211" y="72" width="49" height="32" rx="8"/>
        <rect x="211" y="121" width="49" height="32" rx="8"/>
        <rect x="288" y="76" width="18" height="24" rx="5"/>
      </g>
      <path class="trail-art__line" d="M103 81h20m-20 8h14m-14 8h20m99-59h26m-26 50h26m-26 49h26"/>
      <g class="trail-art__marker">
        <rect x="54" y="84" width="10" height="8" rx="3"/>
        <rect x="151" y="84" width="10" height="8" rx="3"/>
        <circle cx="26" cy="88" r="3"/>
      </g>
    </g>

    <g v-else-if="topic === 'database'">
      <path class="trail-art__line"
            d="M157 36v19H89v17m68-17h69v17m-137 19v20H48v22m41-22h35v22m102-42v20h-34v22m34-22h47v22"/>
      <g class="trail-art__plane">
        <rect x="65" y="72" width="47" height="22" rx="4"/>
        <rect x="203" y="72" width="47" height="22" rx="4"/>
        <path d="M28 145h41v15H28zm76 0h41v15h-41zm68 0h41v15h-41zm81 0h41v15h-41z"/>
        <rect x="28" y="133" width="41" height="16" rx="3"/>
        <rect x="104" y="133" width="41" height="16" rx="3"/>
        <rect x="172" y="133" width="41" height="16" rx="3"/>
        <rect x="253" y="133" width="41" height="16" rx="3"/>
      </g>
      <rect class="trail-art__accent" x="125" y="14" width="64" height="24" rx="6"/>
      <path class="trail-art__line" d="M147 15v22m21-22v22m-90 47h22m115 0h22m-196 57h15m61 0h15m53 0h15m66 0h15"/>
      <path class="trail-art__line" stroke-dasharray="3 4" d="M69 140h35m41 0h27m41 0h40"/>
      <circle class="trail-art__marker" cx="157" cy="26" r="3"/>
    </g>

    <g v-else-if="topic === 'middleware'">
      <path class="trail-art__line" d="M28 83h32m181 0h32m-8-4 6 4-6 4M147 101v20m0-83v22m-4-15 4-6 4 6"/>
      <path class="trail-art__line" stroke-dasharray="3 5" d="M40 63v40m236-47v55M189 137h49m-49 13h75"/>
      <rect class="trail-art__accent" x="62" y="62" width="178" height="42" rx="10"/>
      <g class="trail-art__bright">
        <rect x="72" y="71" width="31" height="24" rx="5"/>
        <rect x="113" y="71" width="31" height="24" rx="5"/>
        <rect x="154" y="71" width="31" height="24" rx="5"/>
        <rect x="195" y="71" width="31" height="24" rx="5"/>
      </g>
      <g class="trail-art__plane">
        <rect x="128" y="119" width="38" height="13" rx="3"/>
        <rect x="128" y="133" width="38" height="13" rx="3"/>
        <rect x="128" y="147" width="38" height="13" rx="3"/>
        <circle cx="146" cy="25" r="13"/>
        <circle cx="284" cy="83" r="10"/>
      </g>
      <path class="trail-art__line" d="m80 78 7 5 7-5m27 0 7 5 7-5m27 0 7 5 7-5m27 0 7 5 7-5m-72-57v8m-4-4h8"/>
      <circle class="trail-art__marker" cx="284" cy="83" r="3"/>
    </g>

    <g v-else-if="topic === 'projects'">
      <rect class="trail-art__plane" x="36" y="26" width="193" height="132" rx="11"/>
      <path class="trail-art__line" d="M36 49h193m-149 0v109m-34-98h24m-24 11h17m-17 11h21"/>
      <g class="trail-art__marker">
        <circle cx="50" cy="38" r="2.5"/>
        <circle cx="60" cy="38" r="2.5"/>
        <circle cx="70" cy="38" r="2.5"/>
      </g>
      <path class="trail-art__line" d="M96 67h42m-35 11h60m-60 11h27m-34 11h16m-16 17h43m-36 11h27m-27 11h44"/>
      <rect class="trail-art__accent" x="166" y="82" width="122" height="80" rx="9"/>
      <path class="trail-art__line" d="M166 101h122m-108 15 7 6-7 6m12 0h17m-29 13h45m-45 8h32"/>
      <circle class="trail-art__marker" cx="278" cy="92" r="2.5"/>
      <path class="trail-art__line" stroke-dasharray="3 5" d="M237 42h48v26"/>
    </g>

    <g v-else-if="topic === 'ops'">
      <g class="trail-art__plane">
        <rect x="27" y="34" width="93" height="32" rx="7"/>
        <rect x="27" y="71" width="93" height="32" rx="7"/>
        <rect x="27" y="108" width="93" height="32" rx="7"/>
        <rect x="160" y="31" width="133" height="72" rx="9"/>
      </g>
      <path class="trail-art__line"
            d="M62 50h43m-43 37h43m-43 37h43m68-79v43h107m-108-8 20-8 17 3 14-20 16 13 12-6 10 3 17-14M120 87h22v43h36"/>
      <g class="trail-art__marker">
        <circle cx="44" cy="50" r="3"/>
        <circle cx="44" cy="87" r="3"/>
        <circle cx="44" cy="124" r="3"/>
        <circle cx="278" cy="51" r="3"/>
      </g>
      <g class="trail-art__accent">
        <path d="m194 109 18 8v17l-18 8-18-8v-17z"/>
        <path d="m234 119 18 8v17l-18 8-18-8v-17z"/>
        <path d="m271 108 18 8v17l-18 8-18-8v-17z"/>
      </g>
      <path class="trail-art__line" d="m176 117 18 8 18-8m-18 8v17m22-15 18 8 18-8m-18 8v17m19-36 18 8 18-8m-18 8v17"/>
    </g>

    <g v-else-if="topic === 'source'">
      <path class="trail-art__line"
            d="M49 46v25a8 8 0 0 0 8 8h42m18 10v25a8 8 0 0 0 8 8h40m18 10v16h80m-75-25h31a8 8 0 0 0 8-8V61h32"/>
      <g class="trail-art__plane">
        <rect x="37" y="26" width="104" height="23" rx="5"/>
        <rect x="98" y="68" width="112" height="24" rx="5"/>
        <rect x="259" y="50" width="34" height="24" rx="5"/>
      </g>
      <rect class="trail-art__accent" x="165" y="111" width="108" height="24" rx="5"/>
      <path class="trail-art__line"
            d="m50 33-5 4 5 4m10-8 5 4-5 4m11-4h51m-8 37-5 5 5 5m10-10 5 5-5 5m13-5h55m-11 38-5 5 5 5m10-10 5 5-5 5m13-5h53"/>
      <circle class="trail-art__marker" cx="263" cy="148" r="4"/>
      <circle class="trail-art__marker" cx="276" cy="62" r="3"/>
      <path class="trail-art__line" stroke-dasharray="3 5" d="M36 153h122"/>
    </g>
  </svg>
</template>
