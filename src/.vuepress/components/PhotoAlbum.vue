<script setup lang="ts">
import {computed, ref} from 'vue';
import xinjiangPhotos from '../data/xinjiang-photos.json';
import seasidePhotos from '../data/seaside-photos.json';
import foodPhotos from '../data/food-photos.json';

type Photo = {
  src: string;
  alt: string;
  caption?: string;
  description?: string;
  date?: string;
  location?: string;
  category: string;
  sourceUrl?: string;
  author?: string
};


// 照片资料独立保存，拍摄日期待补充。
const photos: Photo[] = [...xinjiangPhotos, ...seasidePhotos, ...foodPhotos];
const selectedCategory = ref('全部');
const categories = computed(() => ['全部', ...new Set(photos.map(photo => photo.category))]);
const visiblePhotos = computed(() => selectedCategory.value === '全部' ? photos : photos.filter(photo => photo.category === selectedCategory.value));
// 鼠标点击图片由主题 PhotoSwipe 接管；键盘激活按钮时转发到图片。
function previewPhoto(event: MouseEvent) {
  const button = event.currentTarget as HTMLButtonElement;
  const image = button.querySelector('img');
  if (event.target !== image) image?.click();
}
</script>

<template>
  <div class="devtrail-photo-album">
    <header class="devtrail-photo-album__hero">
      <p class="devtrail-photo-album__eyebrow">LIFE THROUGH MY LENS</p>
      <h1>我的生活记录</h1>
      <p class="devtrail-photo-album__intro">用照片留住那些普通，却不想忘记的日子。</p>
      <p class="devtrail-photo-album__description">路上的风景、城市的街角、和朋友相聚的时刻，<br>还有大福和日常生活里的小小快乐。</p>
      <div class="devtrail-photo-album__frames" aria-hidden="true">
        <div class="devtrail-photo-album__frame devtrail-photo-album__frame--city">
          <div><span>城市的街角</span></div>
          <small>CITY WALKS</small></div>
        <div class="devtrail-photo-album__frame devtrail-photo-album__frame--light">
          <div><span>喜欢的光</span></div>
          <small>ORDINARY DAYS</small></div>
        <div class="devtrail-photo-album__frame devtrail-photo-album__frame--life">
          <div><span>生活的小事</span></div>
          <small>LITTLE MOMENTS</small></div>
      </div>
      <p class="devtrail-photo-album__note">不一定要去很远的地方，也不一定要拍得多好。<br>看到喜欢的光，遇到有趣的事，就按下快门。</p>
    </header>

    <section class="devtrail-photo-album__collection" aria-labelledby="album-title">
      <div class="devtrail-photo-album__section-head">
        <div><p class="devtrail-photo-album__eyebrow">COLLECTED MOMENTS</p>
          <h2 id="album-title">生活里的片刻</h2></div>
        <span class="devtrail-photo-album__count">{{ photos.length }} 张照片</span>
      </div>
      <div v-if="categories.length > 1" class="devtrail-photo-album__filters" aria-label="照片分类">
        <button v-for="category in categories" :key="category" type="button"
                :aria-pressed="selectedCategory === category" @click="selectedCategory = category">{{ category }}
        </button>
      </div>
      <div v-if="photos.length" class="devtrail-photo-album__grid">
        <figure v-for="photo in visiblePhotos" :key="photo.src" class="devtrail-photo-album__photo">
          <button type="button" class="devtrail-photo-album__preview" :aria-label="`放大查看：${photo.alt}`" @click="previewPhoto"><img
              :src="photo.src" :alt="photo.alt" loading="lazy" decoding="async"></button>
          <figcaption>
            <h3>{{ photo.caption || photo.alt }}</h3>
            <p v-if="photo.description" class="devtrail-photo-album__photo-description">{{ photo.description }}</p>
            <div class="devtrail-photo-album__meta">
              <time v-if="photo.date" :datetime="photo.date">{{ photo.date }}</time>
              <span v-if="photo.location">{{ photo.location }}</span>
              <span v-if="photo.category !== photo.location" class="devtrail-photo-album__tag">{{ photo.category }}</span>
            </div>
            <a v-if="photo.sourceUrl" class="devtrail-photo-album__source" :href="photo.sourceUrl" target="_blank" rel="noopener noreferrer">{{ photo.author || '图片来源' }} ↗</a>
          </figcaption>
        </figure>
      </div>
      <div v-else class="devtrail-photo-album__empty">
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <path d="M17 13l3-5h8l3 5h8a4 4 0 014 4v20a4 4 0 01-4 4H9a4 4 0 01-4-4V17a4 4 0 014-4h8z"/>
          <circle cx="24" cy="26" r="9"/>
          <path d="M35 19h2"/>
        </svg>
        <h3>正在收集生活里的片刻</h3>
        <p>第一组照片，等下次带着相机出门回来再放上来。</p>
      </div>
    </section>
    <footer class="devtrail-photo-album__footer">慢慢拍，慢慢记录。让普通的日子，也有迹可循。</footer>
  </div>
</template>
