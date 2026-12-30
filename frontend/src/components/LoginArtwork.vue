<template>
    <div class="horizon" aria-hidden="true">
        <img :src="current" :class="{ dawn: current === defaultImage }" :style="{ opacity }" alt=""
            fetchpriority="high" @load="scheduleNext" @error="skipUnavailable" />
    </div>
</template>

<script>
const defaultImage = '/lunar/dawn.webp'

export default {
    name: 'LoginArtwork',
    props: {
        source: [String, Array],
        interval: Number,
        opacity: Number,
    },
    data() {
        return { defaultImage, index: 0, unavailable: [], timer: null }
    },
    computed: {
        images() {
            const urls = this.source === 'bing'
                ? this.$store.getters.bingWallPapers.map(image => image.url)
                : [this.source].flat()
            return urls.filter(url => typeof url === 'string' && /^(https?:\/\/|\/)/i.test(url)
                && !this.unavailable.includes(url))
        },
        current() {
            return this.images[this.index] || defaultImage
        },
    },
    mounted() {
        this.motion = window.matchMedia('(prefers-reduced-motion: reduce)')
        this.motion.addEventListener('change', this.scheduleNext)
        if (this.source === 'bing' && !this.images.length) this.$store.dispatch('fetchBingWallPapers')
    },
    beforeUnmount() {
        clearTimeout(this.timer)
        this.motion.removeEventListener('change', this.scheduleNext)
    },
    methods: {
        scheduleNext() {
            clearTimeout(this.timer)
            if (this.images.length < 2 || this.motion.matches) return
            this.timer = setTimeout(() => {
                this.index = (this.index + 1) % this.images.length
            }, this.interval > 0 ? this.interval : 3000)
        },
        skipUnavailable() {
            if (this.current === defaultImage) return
            this.unavailable.push(this.current)
            if (this.index >= this.images.length) this.index = 0
        },
    },
}
</script>

<style scoped>
.horizon {
    position: relative;
    overflow: hidden;
    background: var(--sj-inset);
}
img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
}
/* Keep the sunrise near the center of the cropped landscape. */
.dawn { object-position: 28% 60%; }
</style>
