<script setup lang="ts">
definePageMeta({ layout: false })

useHead({
  htmlAttrs: { lang: 'en', class: 'coming-soon-page' },
  title: 'DORS 2027 — 6–7 April 2027',
  meta: [
    { name: 'description', content: 'DORS 2027, 6–7 April 2027, Faculty of Electrical Engineering and Computing.' },
    { property: 'og:title', content: 'DORS 2027' },
    { property: 'og:description', content: '6–7 April 2027, Faculty of Electrical Engineering and Computing. Coming soon!' },
    { property: 'og:image', content: 'https://dors.kset.org/share-img.webp' },
    { property: 'og:image:width', content: '3840' },
    { property: 'og:image:height', content: '2160' },
    { name: 'theme-color', content: '#00080e' },
  ],
  link: [
    { rel: 'icon', href: '/favicon.ico', sizes: 'any' },
    { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
  ],
})

const PANELS = 11
</script>

<template>
  <main class="coming-soon">
    <div class="coming-soon-glass" aria-hidden="true">
      <span v-for="i in PANELS" :key="i" :style="{ '--i': i - 1 }" />
    </div>
    <header class="coming-soon-header">
      <h1>
        <svg viewBox="0 0 174 68" fill="none" role="img" aria-label="DORS">
          <path d="M154.786 68.0072C151.36 68.0072 148.266 67.4076 145.504 66.2086C142.763 64.9881 140.504 63.2538 138.727 61.0056C136.971 58.736 135.858 56.0381 135.387 52.912L144.508 51.5631C145.151 54.2181 146.478 56.2629 148.491 57.6975C150.504 59.1321 152.795 59.8494 155.364 59.8494C156.798 59.8494 158.19 59.6246 159.539 59.1749C160.888 58.7253 161.991 58.0615 162.847 57.1836C163.725 56.3058 164.164 55.2245 164.164 53.9398C164.164 53.4687 164.089 53.0191 163.939 52.5909C163.811 52.1412 163.586 51.7237 163.265 51.3383C162.944 50.9529 162.483 50.5889 161.884 50.2463C161.306 49.9037 160.567 49.5932 159.668 49.3149L147.656 45.782C146.756 45.5251 145.707 45.1611 144.508 44.69C143.331 44.219 142.185 43.5445 141.072 42.6666C139.958 41.7887 139.027 40.6325 138.278 39.1979C137.55 37.742 137.186 35.9113 137.186 33.7059C137.186 30.6012 137.967 28.0211 139.53 25.9656C141.093 23.9101 143.181 22.3792 145.793 21.3728C148.405 20.3665 151.296 19.874 154.465 19.8954C157.655 19.9383 160.503 20.4843 163.008 21.5334C165.513 22.5826 167.611 24.1135 169.303 26.1262C170.994 28.1175 172.215 30.5584 172.964 33.4489L163.522 35.0548C163.179 33.556 162.547 32.2927 161.627 31.265C160.706 30.2372 159.603 29.4557 158.319 28.9204C157.055 28.3851 155.728 28.0961 154.336 28.0532C152.966 28.0104 151.67 28.2031 150.45 28.6314C149.251 29.0382 148.266 29.6377 147.495 30.4299C146.746 31.2221 146.371 32.1643 146.371 33.2562C146.371 34.2626 146.682 35.0869 147.302 35.7293C147.923 36.3502 148.705 36.8534 149.647 37.2388C150.589 37.6242 151.553 37.9454 152.538 38.2023L160.567 40.3863C161.766 40.7075 163.093 41.1357 164.549 41.671C166.005 42.1849 167.397 42.9128 168.725 43.855C170.074 44.7757 171.176 45.9961 172.033 47.5163C172.911 49.0365 173.35 50.9636 173.35 53.2974C173.35 55.7812 172.825 57.9545 171.776 59.8173C170.748 61.6586 169.356 63.1896 167.601 64.41C165.845 65.6091 163.854 66.5084 161.627 67.1079C159.421 67.7074 157.141 68.0072 154.786 68.0072Z" fill="url(#dors-paint0)" />
          <path d="M113.809 20.7947C114.259 20.7947 114.859 20.8163 115.608 20.8591C116.379 20.8805 117.064 20.9445 117.664 21.0515C120.426 21.4797 122.684 22.3902 124.44 23.782C126.217 25.1737 127.524 26.9289 128.359 29.0486C129.194 31.1469 129.611 33.492 129.611 36.0828C129.611 39.9581 128.647 43.2768 126.72 46.0388C125.531 47.7306 123.925 49.0216 121.903 49.9138L130.253 67.0437H120.361L112.765 51.3699H103.018V67.0437H94.2818V20.7947H113.809ZM103.018 43.2126H113.424C113.874 43.2126 114.367 43.191 114.902 43.1482C115.437 43.1054 115.929 43.0197 116.378 42.8914C117.556 42.5702 118.467 42.0352 119.109 41.2859C119.751 40.5151 120.19 39.6685 120.425 38.7478C120.682 37.8059 120.811 36.9176 120.811 36.0828C120.811 35.2477 120.682 34.3697 120.425 33.449C120.19 32.5069 119.751 31.6612 119.109 30.9119C118.467 30.1411 117.556 29.5944 116.378 29.2732C115.929 29.1448 115.437 29.0592 114.902 29.0164C114.367 28.9735 113.874 28.9529 113.424 28.9529H103.018V43.2126Z" fill="url(#dors-paint1)" />
          <path d="M0 67.0436V20.7947H14.9667C15.3307 20.7947 16.0801 20.8054 17.2149 20.8268C18.3497 20.8482 19.4417 20.9231 20.4908 21.0516C24.2164 21.5013 27.3746 22.7967 29.9654 24.9378C32.5562 27.079 34.5261 29.7982 35.875 33.0956C37.224 36.393 37.8984 40.0008 37.8984 43.9191C37.8984 47.8375 37.224 51.4453 35.875 54.7427C34.5261 58.04 32.5562 60.7593 29.9654 62.9005C27.3746 65.0416 24.2164 66.337 20.4908 66.7867C19.4417 66.9151 18.3497 66.9901 17.2149 67.0115C16.0801 67.0329 15.3307 67.0436 14.9667 67.0436H0ZM8.86438 58.8216H14.9667C15.5448 58.8216 16.3263 58.8109 17.3112 58.7895C18.2962 58.7466 19.1847 58.6503 19.977 58.5004C21.9896 58.0936 23.6276 57.1515 24.8909 55.6741C26.1756 54.1967 27.1177 52.4195 27.7172 50.3426C28.3382 48.2657 28.6486 46.1245 28.6486 43.9191C28.6486 41.6067 28.3275 39.412 27.6851 37.3351C27.0642 35.2582 26.1114 33.5024 24.8267 32.0679C23.542 30.6333 21.9254 29.7233 19.977 29.3379C19.1847 29.1666 18.2962 29.0702 17.3112 29.0488C16.3263 29.0274 15.5448 29.0167 14.9667 29.0167H8.86438V58.8216Z" fill="url(#dors-paint2)" />
          <use href="#dors-stroke0" fill="url(#dors-paint3)" />
          <mask id="dors-stroke1" fill="white">
            <use href="#dors-stroke0" />
          </mask>
          <path d="M72.8493 18.9235H72.8529C72.8529 18.9235 72.8493 18.9235 72.8441 18.9235C72.6387 18.8498 72.4333 18.7813 72.2244 18.7146C71.5696 18.3933 70.6619 17.6086 70.8305 15.7442C71.466 8.74841 89.1794 15.8092 89.1794 15.8092L77.6683 4.29461C77.6683 4.29461 74.0501 0.000568663 68.2077 0.000568663C56.0366 -0.103008 56.3385 15.674 56.6054 19.6222C48.2262 23.437 42.3416 32.4166 42.3416 42.8884C42.3416 54.8085 49.9677 64.7975 60.2165 67.429C55.4976 63.4966 52.3587 56.5008 52.3587 48.5254C52.3587 36.2261 59.8233 26.2564 69.0328 26.2564C78.2424 26.2564 85.7069 36.2261 85.7069 48.5254C85.7069 52.0101 85.1065 55.307 84.0391 58.244C87.0534 53.9904 88.8476 48.6658 88.8476 42.8866C88.8476 31.7056 82.1397 22.2257 72.8493 18.92V18.9235Z" stroke-width="0.683048" stroke="url(#dors-paint4)" stroke-opacity="0.2" mask="url(#dors-stroke1)" />
          <defs>
            <linearGradient id="dors-paint0" x1="154.368" y1="19.8948" x2="154.368" y2="68.0072" gradientUnits="userSpaceOnUse">
              <stop offset="0.548077" stop-color="white" />
              <stop offset="1" stop-color="#B2B2B2" />
            </linearGradient>
            <linearGradient id="dors-paint1" x1="112.268" y1="20.7947" x2="112.268" y2="67.0436" gradientUnits="userSpaceOnUse">
              <stop offset="0.548077" stop-color="white" />
              <stop offset="1" stop-color="#B6B6B6" />
            </linearGradient>
            <linearGradient id="dors-paint2" x1="18.9492" y1="20.7947" x2="18.9492" y2="67.0436" gradientUnits="userSpaceOnUse">
              <stop offset="0.548077" stop-color="white" />
              <stop offset="1" stop-color="#B2B2B2" />
            </linearGradient>
            <linearGradient id="dors-paint3" x1="65.7605" y1="6.10352e-05" x2="65.7605" y2="67.429" gradientUnits="userSpaceOnUse">
              <stop stop-color="#0084FF" />
              <stop offset="1" stop-color="#004F99" />
            </linearGradient>
            <linearGradient id="dors-paint4" x1="65.7605" y1="67.429" x2="65.7605" y2="6.10352e-05" gradientUnits="userSpaceOnUse">
              <stop stop-color="white" stop-opacity="0" />
              <stop offset="1" stop-color="white" />
            </linearGradient>
            <path id="dors-stroke0" d="M72.8493 18.9235H72.8529C72.8529 18.9235 72.8493 18.9235 72.8441 18.9235C72.6387 18.8498 72.4333 18.7813 72.2244 18.7146C71.5696 18.3933 70.6619 17.6086 70.8305 15.7442C71.466 8.74841 89.1794 15.8092 89.1794 15.8092L77.6683 4.29461C77.6683 4.29461 74.0501 0.000568663 68.2077 0.000568663C56.0366 -0.103008 56.3385 15.674 56.6054 19.6222C48.2262 23.437 42.3416 32.4166 42.3416 42.8884C42.3416 54.8085 49.9677 64.7975 60.2165 67.429C55.4976 63.4966 52.3587 56.5008 52.3587 48.5254C52.3587 36.2261 59.8233 26.2564 69.0328 26.2564C78.2424 26.2564 85.7069 36.2261 85.7069 48.5254C85.7069 52.0101 85.1065 55.307 84.0391 58.244C87.0534 53.9904 88.8476 48.6658 88.8476 42.8866C88.8476 31.7056 82.1397 22.2257 72.8493 18.92V18.9235Z" />
          </defs>
        </svg>
      </h1>
      <p>06 — 07/04/2027<br>Faculty of Electrical Engineering<br>and Computing</p>
    </header>
    <p class="coming-soon-message">
      Coming soon!
    </p>
  </main>
</template>

<style>
@import '~/assets/css/manrope.css';

@font-face {
  font-family: 'Open Sans Condensed';
  font-weight: 300;
  font-display: swap;
  src: url('/fonts/open-sans-condensed-latin-ext-300-normal.woff2') format('woff2');
  unicode-range: U+100-130, U+132-151, U+154-17F;
}
@font-face {
  font-family: 'Open Sans Condensed';
  font-weight: 300;
  font-display: swap;
  src: url('/fonts/open-sans-condensed-latin-300-normal.woff2') format('woff2');
  unicode-range: U+20-7E, U+A0-FF, U+2013-2014;
}

html.coming-soon-page,
html.coming-soon-page body {
  margin: 0;
  height: 100%;
  background: #00080e;
  overflow: hidden;
}

/* `--u` is one pixel of the 3840x2160 (portrait: 1608x3496) design, limited so the text always fits. */
.coming-soon {
  --u: min(max(100cqw / 3840, 100cqh / 2160), 100cqh / 1300);
  --art-top: 0%;
  --art-height: 126.5%;
  container-type: size;
  position: relative;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  color: #fff;
  background: #00080e;
  -webkit-font-smoothing: antialiased;
}

.coming-soon-glass {
  --ramp: #03e4cc 70.5%, #01cecf 72.3%, #01acd7 74.8%, #028cde 77.3%, #0276dc 79.4%, #0168d2 81.4%, #0160be 83.4%, #0155a4 85.6%, #014a8a 87.5%, #023d6e 89.5%, #02304f 91.6%, #011d30 94.1%, #000f1b 96.6%, #00080e 100.0%;
  --ramp-left: #01acd7 58.5%, #028cde 73.1%, #0276dc 78.7%, #0168d2 80.4%, #0160be 82.0%, #0155a4 83.6%, #014a8a 86.1%, #023d6e 88.9%, #02304f 91.4%, #011d30 94.0%, #000f1b 96.6%, #00080e 100.0%;
  --ry-left: 1.983;
  position: absolute;
  inset: 0 0 0 -1.2%;
  display: flex;
}
.coming-soon-glass span,
.coming-soon-glass span::before,
.coming-soon-glass span::after {
  background:
    radial-gradient(var(--rx) calc(var(--art-height) * 2.433) at var(--x) calc(var(--art-top) + var(--art-height) * var(--y)), var(--ramp)),
    radial-gradient(var(--rx-left) calc(var(--art-height) * var(--ry-left)) at var(--x-left) calc(var(--art-top) + var(--art-height) * var(--y-left)), var(--ramp-left));
  background-blend-mode: lighten;
}
.coming-soon-glass span {
  --x: calc(439.2% - 32.82% * var(--i));
  --rx: 286.5%;
  --y: 2.500;
  --x-left: calc(89.2% - 32.90% * var(--i));
  --rx-left: 262.1%;
  --y-left: 2.495;
  position: relative;
  flex: 1;
}
/* Percentages are of the edge, which is 4% of the panel. */
.coming-soon-glass span::before,
.coming-soon-glass span::after {
  content: '';
  position: absolute;
  inset: 0 auto 0 0;
  width: 4%;
}
.coming-soon-glass span::before {
  --x: calc(15120.5% - 1036.9% * var(--i));
  --rx: 11136.1%;
  --y: 2.516;
  --x-left: calc(2545.6% - 837.1% * var(--i));
  --rx-left: 7165.2%;
  --y-left: 2.499;
}
.coming-soon-glass span::after {
  --x: calc(8704.7% - 773.2% * var(--i));
  --rx: 8438.9%;
  --y: 2.486;
  --x-left: calc(-2822.1% - 505.3% * var(--i));
  --rx-left: 8812.2%;
  --y-left: 2.394;
  inset: 0 0 0 auto;
}
.coming-soon-glass::after {
  content: '';
  position: absolute;
  inset: 0;
  opacity: 0.05;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.5' numOctaves='1' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 4 0 0 0 -1.5'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)'/%3E%3C/svg%3E");
}

.coming-soon-header {
  position: absolute;
  top: calc(140 * var(--u));
  left: calc(160 * var(--u));
  box-sizing: border-box;
  width: calc(1244 * var(--u));
  height: calc(328 * var(--u));
  border-bottom: max(1px, 1.5 * var(--u)) solid rgb(255 255 255 / 50%);
}
.coming-soon-header h1,
.coming-soon-header p,
.coming-soon-message {
  margin: 0;
}
.coming-soon-header svg {
  display: block;
  width: calc(696 * var(--u));
}
.coming-soon-header p {
  position: absolute;
  top: calc(68 * var(--u));
  left: calc(748 * var(--u));
  font: 300 calc(49.2 * var(--u)) / calc(68 * var(--u)) 'Open Sans Condensed', 'Open Sans', sans-serif;
  white-space: nowrap;
}
.coming-soon-message {
  position: absolute;
  top: 50%;
  left: calc(160 * var(--u));
  font: 500 calc(136 * var(--u)) / 1 'Manrope', system-ui, sans-serif;
  white-space: nowrap;
  transform: translateY(-50%);
}

@media (max-aspect-ratio: 6/5) {
  .coming-soon {
    --u: min(max(100cqw / 1608, 100cqh / 3496), 100cqw / 1418);
    --art-top: 28.5%;
    --art-height: 71.5%;
  }
  .coming-soon-glass {
    --ry-left: 1.640;
    left: 0;
  }
  .coming-soon-glass span {
    --x-left: calc(-299.2% - 27.98% * var(--i));
    --rx-left: 863.1%;
    --y-left: 2.034;
  }
  .coming-soon-glass span::before {
    --x-left: calc(-8456.9% - 910.2% * var(--i));
    --rx-left: 23068.1%;
    --y-left: 1.934;
  }
  .coming-soon-glass span::after {
    --x-left: calc(-2548.2% - 1694.8% * var(--i));
    --rx-left: 16025.4%;
    --y-left: 1.996;
  }
  .coming-soon-glass span:nth-child(-n + 4),
  .coming-soon-glass span:nth-child(n + 10) {
    display: none;
  }
  .coming-soon-header {
    top: calc(112 * var(--u));
    left: calc(128 * var(--u));
    transform: scale(0.934);
    transform-origin: left top;
  }
  .coming-soon-message {
    left: calc(128 * var(--u));
    font-size: calc(96 * var(--u));
  }
}
</style>

