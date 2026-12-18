import webpush from 'web-push';
import { prisma } from '@ielts/db';

export async function runRemindersCron(): Promise<void> {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:admin@ielts-ustoz.uz';

  if (!publicKey || !privateKey) {
    console.warn('[cron:reminders] VAPID kalitlari sozlanmagan, push yuborish o‘tkazildi.');
    return;
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);

  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);

  const subscriptions = await prisma.pushSubscription.findMany({
    where: { isActive: true },
    include: {
      user: {
        select: {
          name: true,
          streak: {
            select: {
              currentStreak: true,
              lastActiveDate: true,
            },
          },
        },
      },
    },
  });

  let sent = 0;
  let deactivated = 0;

  for (const sub of subscriptions) {
    const lastActive = sub.user.streak?.lastActiveDate;
    if (lastActive && lastActive >= todayStart) {
      continue; // Bugun allaqachon mashq bajargan
    }

    const streakDays = sub.user.streak?.currentStreak ?? 0;
    const payload = JSON.stringify({
      title: 'IELTS Ustoz — Bugungi 5 daqiqalik mashq!',
      body:
        streakDays > 0
          ? `${sub.user.name || 'Salom'}! ${streakDays} kunlik streakni yo‘qotmaslik uchun bugungi darsni bajaring.`
          : `${sub.user.name || 'Salom'}! Bugungi rejangizdagi qisqa mashq sizni kutmoqda.`,
      url: '/',
    });

    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        payload
      );
      sent += 1;
    } catch (err) {
      const statusCode = (err as { statusCode?: number }).statusCode;
      if (statusCode === 404 || statusCode === 410) {
        await prisma.pushSubscription.update({
          where: { id: sub.id },
          data: { isActive: false },
        });
        deactivated += 1;
      }
    }
  }

  console.log(`[cron:reminders] Yuborildi=${sent}, O‘chirildi=${deactivated}`);
}
