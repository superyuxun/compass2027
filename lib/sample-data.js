// Made-up data. Never put real names, messages or events in this file.
import { DAY, dayKey, startOfDay } from '../public/time.js'

const LONG = 'This is a deliberately long message to check that the board copes. '.repeat(8) +
  '這是一段很長的測試訊息，用來確認看板可以正常換行與顯示。'.repeat(6)
const UNTRUSTED = '<img src=x onerror="alert(1)"> <b>This must show as plain text</b>'

export function sampleSchedule(testCase, now = Date.now()) {
  if (testCase === 'empty') return []
  // Every day has the same plan: [start, end, title, location]
  const plan = [
    ['08:00', '09:30', '早餐 Breakfast', '廚房 Kitchen'],
    ['10:00', '12:00', 'Sample workshop', 'Studio A'],
    ['12:30', '13:30', '午餐 Lunch', '廚房 Kitchen'],
    ['14:00', '17:00', '自由創作時間 Open studio', 'Studio B'],
    ['18:30', '19:30', '晚餐 Dinner', '廚房 Kitchen'],
    ['20:00', '22:00', 'Sample film night', '客廳 Living room'],
  ]
  if (testCase === 'long') {
    plan.push(['00:00', '23:59', `${UNTRUSTED} ${LONG}`, `A very long location name ${LONG}`])
    for (let hour = 10; hour < 24; hour++) {
      plan.push([`${hour}:00`, `${hour}:45`, `Busy day item ${hour} 忙碌的一天`, 'Studio A'])
    }
  }
  const events = []
  for (let i = 0; i < 8; i++) {
    const day = dayKey(startOfDay(now) + i * DAY)
    for (const [start, end, title, location] of plan) {
      events.push({ title, location, start: `${day}T${start}:00+08:00`, end: `${day}T${end}:00+08:00`, allDay: false })
    }
  }
  return events.sort((a, b) => a.start.localeCompare(b.start))
}

function sampleMessages(testCase, texts, now) {
  if (testCase === 'empty') return []
  const all = testCase === 'long' ? [LONG, UNTRUSTED, 'x'.repeat(400), ...texts] : texts
  return all.map((text, i) => ({
    author: `Sample person ${i + 1}`,
    text,
    time: new Date(now - (i * 5 + 1) * 3_600_000).toISOString(),
  }))
}

export function sampleAnnouncements(testCase, now = Date.now()) {
  return sampleMessages(testCase, [
    '明天早上十點在 Studio A 集合，請自備水壺。\nMeet in Studio A at 10:00 tomorrow. Bring a water bottle.',
    'Please label your food in the fridge. 冰箱裡的食物請寫上名字。',
  ], now)
}

export function sampleFeed(testCase, now = Date.now()) {
  const channels = ['media', 'activities', 'resources']
  return sampleMessages(testCase, [
    'A sample article about shared houses\nWhat happens when thirty people cook, make and rest together for three weeks? ' +
      'This made-up summary is long enough to need a few lines on the big screen.\nexample.com',
    'Anyone up for a walk before dinner?',
    'A good introduction to printmaking: https://example.com/printmaking',
    '昨天工作坊的照片\n[1 picture, see Discord]',
    '晚上一起玩桌遊嗎？',
    '附近的美術用品店：https://example.com/art-shop',
  ], now).map((message, i) => ({ channel: channels[i % 3], ...message }))
}
