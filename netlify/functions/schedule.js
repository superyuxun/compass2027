import { dataFunction } from '../../lib/data-function.js'
import { readCalendar } from '../../lib/google-calendar.js'
import { sampleSchedule } from '../../lib/sample-data.js'

export default dataFunction({
  name: 'schedule',
  needs: ['GOOGLE_SERVICE_ACCOUNT_EMAIL', 'GOOGLE_PRIVATE_KEY', 'GOOGLE_CALENDAR_ID'],
  sample: sampleSchedule,
  load: () => readCalendar(),
})

export const config = { path: '/api/schedule' }
