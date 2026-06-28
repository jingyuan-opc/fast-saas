<template>
    <NuxtLink to="/" class="flex-shrink-0 flex items-center">
        <!-- <span class="ml-2 font-bold text-gray-900 dark:text-white">
              Fast Saas
            </span> -->
        <!-- <img src="/logo.png" alt="logo" style="height: 40px;" /> -->

        <svg xmlns="http://www.w3.org/2000/svg" width="140" height="50" viewBox="0 0 140 50" fill="none"
            class="fast-saas-logo">
            <defs>
                <!-- Rainbow gradient -->
                <linearGradient id="rainbowGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" style="stop-color:#ef4444" />
                    <stop offset="17%" style="stop-color:#f97316" />
                    <stop offset="33%" style="stop-color:#eab308" />
                    <stop offset="50%" style="stop-color:#22c55e" />
                    <stop offset="67%" style="stop-color:#3b82f6" />
                    <stop offset="83%" style="stop-color:#8b5cf6" />
                    <stop offset="100%" style="stop-color:#ec4899" />
                </linearGradient>

                <!-- Rainbow gradient vertical for icon -->
                <linearGradient id="rainbowGradientVertical" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style="stop-color:#ef4444" />
                    <stop offset="25%" style="stop-color:#eab308" />
                    <stop offset="50%" style="stop-color:#22c55e" />
                    <stop offset="75%" style="stop-color:#3b82f6" />
                    <stop offset="100%" style="stop-color:#ec4899" />
                </linearGradient>

            </defs>

            <!-- Logo Icon - AI Symbol -->
            <g transform="translate(2, 6)">
                <!-- Background with rainbow stroke -->
                <circle cx="19" cy="19" r="16" fill="none" stroke="url(#rainbowGradientVertical)" stroke-width="1.8" />

                <!-- AI Circuit/Brain pattern with rainbow gradient -->
                <g stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"
                    stroke="url(#rainbowGradientVertical)">
                    <!-- Main hexagon shape -->
                    <path d="M19 9 L28 14 L28 24 L19 29 L10 24 L10 14 Z" />

                    <!-- Inner circuit lines -->
                    <path d="M15 14 L19 11 L23 14" stroke-width="1.1" />
                    <path d="M15 24 L19 27 L23 24" stroke-width="1.1" />
                    <path d="M12 19 L15 19" stroke-width="1.1" />
                    <path d="M23 19 L26 19" stroke-width="1.1" />
                </g>

                <!-- Center dot with rainbow fill -->
                <circle cx="19" cy="19" r="2.2" fill="url(#rainbowGradient)" />

                <!-- Connection dots with rainbow -->
                <circle cx="19" cy="11" r="1.5" fill="#ef4444" />
                <circle cx="26" cy="19" r="1.5" fill="#eab308" />
                <circle cx="19" cy="27" r="1.5" fill="#22c55e" />
                <circle cx="12" cy="19" r="1.5" fill="#3b82f6" />

                <!-- Speed/Flash rainbow accent -->
                <path d="M26 9 L28 13 L27 12 L29 14 L27 15 L30 16 L25 13 L26 13 L24 11 Z" fill="url(#rainbowGradient)"
                    transform="translate(0, -2)" />
            </g>

            <!-- Logo Text -->
            <g transform="translate(43, 31)">
                <!-- "AI" - emphasized -->
                <text x="0" y="0" font-size="19" class="logo-text-ai">AI</text>

                <!-- "fast" -->
                <text x="23" y="0" font-size="17" class="logo-text-main">fast</text>

                <!-- "saas" with gradient -->
                <text x="62" y="0" font-size="17" class="logo-text-main">saas</text>
            </g>
        </svg>
        <UBadge class="ml-2"  >演示站</UBadge>


    </NuxtLink>
</template>

<style scoped>
.logo-text-ai {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-weight: 900;
    fill: url(#rainbowGradient);
}

.logo-text-main {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-weight: 700;
    fill: url(#rainbowGradient);
}
</style>