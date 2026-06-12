<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Sign In</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <form @submit.prevent="submit">
        <ion-list inset>
          <ion-item>
            <ion-input
              v-model="username"
              autocomplete="username"
              label="User Name"
              label-placement="stacked"
              required
            />
          </ion-item>
          <ion-item>
            <ion-input
              v-model="password"
              autocomplete="current-password"
              label="Password"
              label-placement="stacked"
              required
              type="password"
            />
          </ion-item>
        </ion-list>

        <ion-note v-if="error" color="danger">{{ error }}</ion-note>

        <ion-button expand="block" type="submit" :disabled="signingIn || !canSubmit">
          <ion-spinner v-if="signingIn" name="crescent" />
          <span v-else>Sign In</span>
        </ion-button>
      </form>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonList,
  IonNote,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { authenticateWithBasicCredentials } from '../services/authService';

const route = useRoute();
const router = useRouter();
const username = ref('');
const password = ref('');
const signingIn = ref(false);
const error = ref('');

const canSubmit = computed(() => Boolean(username.value.trim() && password.value));

async function submit(): Promise<void> {
  if (!canSubmit.value || signingIn.value) {
    return;
  }

  signingIn.value = true;
  error.value = '';

  try {
    await authenticateWithBasicCredentials(username.value.trim(), password.value);
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/production-runs';
    router.replace(redirect);
  } catch (caughtError) {
    error.value = caughtError instanceof Error ? caughtError.message : 'Sign in failed.';
  } finally {
    signingIn.value = false;
  }
}
</script>
