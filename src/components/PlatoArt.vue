<script setup>
import { computed } from 'vue'
const props = defineProps({ tipo: { type: String, default: 'general' } })
const drink = computed(() => props.tipo === 'mocochinchi')
const bread = computed(() => props.tipo === 'horneado')
</script>

<template>
  <svg viewBox="0 0 360 230" role="img" aria-label="Ilustración gastronómica" class="plato-art">
    <defs>
      <pattern id="woven" width="16" height="16" patternUnits="userSpaceOnUse">
        <path d="M0 8 8 0 16 8 8 16Z" fill="none" stroke="currentColor" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="360" height="230" :fill="drink ? '#d9a67c' : bread ? '#e1ba75' : '#c98b69'"/>
    <path d="M0 0h86L0 230Zm360 230h-90l90-230Z" fill="url(#woven)" color="#fff2d3" opacity=".3"/>
    <ellipse cx="184" cy="194" rx="107" ry="14" fill="#653b29" opacity=".2"/>
    <g v-if="drink">
      <path d="M137 37h86l-10 139q-32 14-66 0Z" fill="#fff0d9" opacity=".86"/>
      <path d="M144 66h72l-8 105q-28 11-56 0Z" fill="#a75a29"/>
      <ellipse cx="180" cy="65" rx="36" ry="8" fill="#d98b46"/>
      <ellipse cx="177" cy="104" rx="17" ry="13" fill="#e8ad57" transform="rotate(-25 177 104)"/>
      <path d="m195 72 14-47" stroke="#754428" stroke-width="5" stroke-linecap="round"/>
      <path d="M153 79l7 80" stroke="#ffe9b9" stroke-width="4" opacity=".4"/>
    </g>
    <g v-else>
      <ellipse cx="180" cy="119" rx="115" ry="79" fill="#f6e4be"/>
      <ellipse cx="180" cy="114" rx="115" ry="78" fill="#fff1d5"/>
      <ellipse cx="180" cy="114" rx="98" ry="64" fill="#e9d3a9"/>
      <ellipse cx="180" cy="111" rx="93" ry="59" fill="#f8e7c4"/>
      <g v-if="bread">
        <g v-for="(pos, i) in [[145,96],[194,92],[169,127],[219,126]]" :key="i" :transform="'translate('+pos[0]+' '+pos[1]+') rotate('+(i*16-20)+')'">
          <ellipse cy="4" rx="26" ry="16" fill="#ae6929"/>
          <ellipse rx="26" ry="16" fill="#e4a444"/>
          <path d="M-16-4q16-9 32 0M-10 4q12-5 23 0" fill="none" stroke="#f5cb76" stroke-width="3" stroke-linecap="round"/>
        </g>
      </g>
      <g v-else>
        <path d="M103 115q5-34 40-39 32-11 55 13 25 16 8 45-24 25-63 15-35-5-40-34Z" fill="#ad552d"/>
        <path d="M108 111q4-26 37-32 32-6 52 15 16 18 0 39-29 22-67 7-20-9-22-29Z" fill="#cb7840"/>
        <g v-for="i in 48" :key="i" :transform="'translate('+(117 + ((i*31)%77))+' '+(89 + ((i*19)%45))+') rotate('+((i*37)%180)+')'">
          <ellipse rx="4.5" ry="1.6" :fill="i%3 ? '#e5a45d' : '#824329'"/>
        </g>
        <g transform="translate(224 86) rotate(18)">
          <ellipse rx="23" ry="17" fill="#fff6df"/>
          <circle r="9" fill="#edaa32"/><circle cx="-2" cy="-3" r="4" fill="#ffd169"/>
        </g>
        <g v-for="(y,i) in [118,132,145]" :key="y" :transform="'translate(224 '+y+') rotate(-22)'">
          <ellipse rx="18" ry="6" fill="#b87928"/><ellipse cy="-2" rx="17" ry="5" fill="#edb849"/>
        </g>
        <g fill="#62804a">
          <ellipse cx="131" cy="97" rx="7" ry="3" transform="rotate(-25 131 97)"/>
          <ellipse cx="141" cy="93" rx="7" ry="3" transform="rotate(30 141 93)"/>
          <ellipse cx="136" cy="101" rx="5" ry="3"/>
        </g>
      </g>
    </g>
  </svg>
</template>
