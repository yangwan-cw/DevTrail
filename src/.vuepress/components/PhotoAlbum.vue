<script setup lang="ts">
import {computed, ref} from 'vue';

type Photo = {
  src: string;
  alt: string;
  caption?: string;
  date?: string;
  location?: string;
  category: string;
  sourceUrl?: string;
  author?: string
};


const photos: Photo[] = [
  {
    src: 'https://images.unsplash.com/photo-1586251923081-e43d79e4be74?auto=format&fit=crop&w=1000&q=85',
    alt: '夕阳下坐在石板路上的猫',
    caption: '夕阳里的小家伙',
    category: '日常',
    author: 'Daniel Radu',
    sourceUrl: 'https://unsplash.com/photos/cat-walks-on-cobblestone-street-at-sunset-DpzkGcrgZbs'
  },
  {
    src: 'https://images.unsplash.com/photo-1418985227304-f32df7d84e39?auto=format&fit=crop&w=1000&q=85',
    alt: '暮色中的城市与湖泊',
    caption: '城市慢慢亮起来',
    category: '城市',
    author: 'Alberto Restifo',
    sourceUrl: 'https://unsplash.com/photos/photo-of-city-during-nighttime-HYA9Ak06qR8'
  },
];
const selectedCategory = ref('全部');
const categories = computed(() => ['全部', ...new Set(photos.map(photo => photo.category))]);
const visiblePhotos = computed(() => selectedCategory.value === '全部' ? photos : photos.filter(photo => photo.category === selectedCategory.value));
</script>

<template>
  <div class="photo-album">
    <header class="photo-album__hero">
      <p class="photo-album__eyebrow">LIFE THROUGH MY LENS</p>
      <h1>我的生活记录</h1>
      <p class="photo-album__intro">用照片留住那些普通，却不想忘记的日子。</p>
      <p class="photo-album__description">路上的风景、城市的街角、和朋友相聚的时刻，<br>还有大福和日常生活里的小小快乐。</p>
      <div class="photo-album__frames" aria-hidden="true">
        <div class="photo-album__frame photo-album__frame--city">
          <div><span>城市的街角</span></div>
          <small>CITY WALKS</small></div>
        <div class="photo-album__frame photo-album__frame--light">
          <div><span>喜欢的光</span></div>
          <small>ORDINARY DAYS</small></div>
        <div class="photo-album__frame photo-album__frame--life">
          <div><span>生活的小事</span></div>
          <small>LITTLE MOMENTS</small></div>
      </div>
      <p class="photo-album__note">不一定要去很远的地方，也不一定要拍得多好。<br>看到喜欢的光，遇到有趣的事，就按下快门。</p>
    </header>

    <section class="photo-album__collection" aria-labelledby="album-title">
      <div class="photo-album__section-head">
        <div><p class="photo-album__eyebrow">COLLECTED MOMENTS</p>
          <h2 id="album-title">生活里的片刻</h2></div>
        <span class="photo-album__count">{{ photos.length }} 张照片</span>
      </div>
      <p class="photo-album__demo-note">以下为 Unsplash 示例照片，用于预览相册布局。</p>
      <div v-if="categories.length > 2" class="photo-album__filters" aria-label="照片分类">
        <button v-for="category in categories" :key="category" type="button"
                :aria-pressed="selectedCategory === category" @click="selectedCategory = category">{{ category }}
        </button>
      </div>
      <div v-if="photos.length" class="photo-album__grid">
        <figure v-for="photo in visiblePhotos" :key="photo.src" class="photo-album__photo">
          <a :href="photo.src" target="_blank" rel="noopener noreferrer" :aria-label="`查看原图：${photo.alt}`"><img
              :src="photo.src" :alt="photo.alt" loading="lazy" decoding="async"></a>
          <figcaption><h3>{{ photo.caption || photo.alt }}</h3>
            <p v-if="photo.date || photo.location">
              <time v-if="photo.date" :datetime="photo.date">{{ photo.date }}</time>
              <span v-if="photo.date && photo.location"> · </span>{{ photo.location }}
            </p>
            <span class="photo-album__tag">{{ photo.category }}</span><a v-if="photo.sourceUrl"
                                                                         class="photo-album__source"
                                                                         :href="photo.sourceUrl" target="_blank"
                                                                         rel="noopener noreferrer">{{
                photo.author || '图片来源'
              }} · Unsplash ↗</a></figcaption>
        </figure>
      </div>
      <div v-else class="photo-album__empty">
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <path d="M17 13l3-5h8l3 5h8a4 4 0 014 4v20a4 4 0 01-4 4H9a4 4 0 01-4-4V17a4 4 0 014-4h8z"/>
          <circle cx="24" cy="26" r="9"/>
          <path d="M35 19h2"/>
        </svg>
        <h3>正在收集生活里的片刻</h3>
        <p>第一组照片，等下次带着相机出门回来再放上来。</p>
      </div>
    </section>
    <footer class="photo-album__footer">慢慢拍，慢慢记录。让普通的日子，也有迹可循。</footer>
  </div>
</template>
