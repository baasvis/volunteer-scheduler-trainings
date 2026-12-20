import * as migration_20250107_215304 from './20250107_215304';
import * as migration_20250131_082459_add_phone_number from './20250131_082459_add_phone_number';
import * as migration_20250402_113720_timezones_in_event_template from './20250402_113720_timezones_in_event_template';
import * as migration_20251027_155038_payload_version_migration from './20251027_155038_payload_version_migration';
import * as migration_20251116_184923_add_tags_collection from './20251116_184923_add_tags_collection';
import * as migration_20251220_014719_add_user_notification_preferences_collection from './20251220_014719_add_user_notification_preferences_collection';
import * as migration_20260105_132536_add_announcements_collection from './20260105_132536_add_announcements_collection';
import * as migration_20260112_112028_add_announcements_status from './20260112_112028_add_announcements_status';
import * as migration_20260120_173332_add_locations_collection from './20260120_173332_add_locations_collection';
import * as migration_20260125_145020 from './20260125_145020';
import * as migration_20260215_130411_add_locations_to_templates from './20260215_130411_add_locations_to_templates';
import * as migration_20260216_081257_revert_locked_documents from './20260216_081257_revert_locked_documents';
import * as migration_20260328_194746_enable_user_sessions from './20260328_194746_enable_user_sessions';
import * as migration_20260412_225016_add_webcal_tokens_collection from './20260412_225016_add_webcal_tokens_collection';
import * as migration_20260511_215545_add_payload_jobs from './20260511_215545_add_payload_jobs';
import * as migration_20261004_160945_add_default_role from './20261004_160945_add_default_role';
import * as migration_20261007_200852_add_volunteer_engagement from './20261007_200852_add_volunteer_engagement';
import * as migration_20261008_132557_badges_as_marks from './20261008_132557_badges_as_marks';
import * as migration_20261008_180940_special_events from './20261008_180940_special_events';
import * as migration_20261022_084245_payload_v3_91_0 from './20261022_084245_payload_v3_91_0';
import * as migration_20261024_163050_add_event_cancellation_email_task from './20261024_163050_add_event_cancellation_email_task';
import * as migration_20261113_113242_trainings_from_notion from './20261113_113242_trainings_from_notion';
import * as migration_20261120_123428_add_skill_goal_and_training_type from './20261120_123428_add_skill_goal_and_training_type';
import * as migration_20261205_130913_add_training_step_ticks from './20261205_130913_add_training_step_ticks';
import * as migration_20261209_140217_training_active_facts_photos from './20261209_140217_training_active_facts_photos';
import * as migration_20261209_142411_training_sections_tree from './20261209_142411_training_sections_tree';
import * as migration_20261209_153223_shift_required_trainings from './20261209_153223_shift_required_trainings';
import * as migration_20261213_100158_add_qualified_trainers from './20261213_100158_add_qualified_trainers';
import * as migration_20261213_131629_message_partly_sent_and_thank_you_text from './20261213_131629_message_partly_sent_and_thank_you_text';
import * as migration_20261213_140145_new_time_emails_queue from './20261213_140145_new_time_emails_queue';
import * as migration_20261220_130504_add_skill_places from './20261220_130504_add_skill_places';
import * as migration_20261220_160337_training_locations from './20261220_160337_training_locations';

export const migrations = [
  {
    up: migration_20250107_215304.up,
    down: migration_20250107_215304.down,
    name: '20250107_215304',
  },
  {
    up: migration_20250131_082459_add_phone_number.up,
    down: migration_20250131_082459_add_phone_number.down,
    name: '20250131_082459_add_phone_number',
  },
  {
    up: migration_20250402_113720_timezones_in_event_template.up,
    down: migration_20250402_113720_timezones_in_event_template.down,
    name: '20250402_113720_timezones_in_event_template',
  },
  {
    up: migration_20251027_155038_payload_version_migration.up,
    down: migration_20251027_155038_payload_version_migration.down,
    name: '20251027_155038_payload_version_migration',
  },
  {
    up: migration_20251116_184923_add_tags_collection.up,
    down: migration_20251116_184923_add_tags_collection.down,
    name: '20251116_184923_add_tags_collection',
  },
  {
    up: migration_20251220_014719_add_user_notification_preferences_collection.up,
    down: migration_20251220_014719_add_user_notification_preferences_collection.down,
    name: '20251220_014719_add_user_notification_preferences_collection',
  },
  {
    up: migration_20260105_132536_add_announcements_collection.up,
    down: migration_20260105_132536_add_announcements_collection.down,
    name: '20260105_132536_add_announcements_collection',
  },
  {
    up: migration_20260112_112028_add_announcements_status.up,
    down: migration_20260112_112028_add_announcements_status.down,
    name: '20260112_112028_add_announcements_status',
  },
  {
    up: migration_20260120_173332_add_locations_collection.up,
    down: migration_20260120_173332_add_locations_collection.down,
    name: '20260120_173332_add_locations_collection',
  },
  {
    up: migration_20260125_145020.up,
    down: migration_20260125_145020.down,
    name: '20260125_145020',
  },
  {
    up: migration_20260215_130411_add_locations_to_templates.up,
    down: migration_20260215_130411_add_locations_to_templates.down,
    name: '20260215_130411_add_locations_to_templates',
  },
  {
    up: migration_20260216_081257_revert_locked_documents.up,
    down: migration_20260216_081257_revert_locked_documents.down,
    name: '20260216_081257_revert_locked_documents',
  },
  {
    up: migration_20260328_194746_enable_user_sessions.up,
    down: migration_20260328_194746_enable_user_sessions.down,
    name: '20260328_194746_enable_user_sessions',
  },
  {
    up: migration_20260412_225016_add_webcal_tokens_collection.up,
    down: migration_20260412_225016_add_webcal_tokens_collection.down,
    name: '20260412_225016_add_webcal_tokens_collection',
  },
  {
    up: migration_20260511_215545_add_payload_jobs.up,
    down: migration_20260511_215545_add_payload_jobs.down,
    name: '20260511_215545_add_payload_jobs',
  },
  {
    up: migration_20261004_160945_add_default_role.up,
    down: migration_20261004_160945_add_default_role.down,
    name: '20261004_160945_add_default_role',
  },
  {
    up: migration_20261007_200852_add_volunteer_engagement.up,
    down: migration_20261007_200852_add_volunteer_engagement.down,
    name: '20261007_200852_add_volunteer_engagement',
  },
  {
    up: migration_20261008_132557_badges_as_marks.up,
    down: migration_20261008_132557_badges_as_marks.down,
    name: '20261008_132557_badges_as_marks',
  },
  {
    up: migration_20261008_180940_special_events.up,
    down: migration_20261008_180940_special_events.down,
    name: '20261008_180940_special_events',
  },
  {
    up: migration_20261022_084245_payload_v3_91_0.up,
    down: migration_20261022_084245_payload_v3_91_0.down,
    name: '20261022_084245_payload_v3_91_0',
  },
  {
    up: migration_20261024_163050_add_event_cancellation_email_task.up,
    down: migration_20261024_163050_add_event_cancellation_email_task.down,
    name: '20261024_163050_add_event_cancellation_email_task',
  },
  {
    up: migration_20261113_113242_trainings_from_notion.up,
    down: migration_20261113_113242_trainings_from_notion.down,
    name: '20261113_113242_trainings_from_notion',
  },
  {
    up: migration_20261120_123428_add_skill_goal_and_training_type.up,
    down: migration_20261120_123428_add_skill_goal_and_training_type.down,
    name: '20261120_123428_add_skill_goal_and_training_type',
  },
  {
    up: migration_20261205_130913_add_training_step_ticks.up,
    down: migration_20261205_130913_add_training_step_ticks.down,
    name: '20261205_130913_add_training_step_ticks',
  },
  {
    up: migration_20261209_140217_training_active_facts_photos.up,
    down: migration_20261209_140217_training_active_facts_photos.down,
    name: '20261209_140217_training_active_facts_photos',
  },
  {
    up: migration_20261209_142411_training_sections_tree.up,
    down: migration_20261209_142411_training_sections_tree.down,
    name: '20261209_142411_training_sections_tree',
  },
  {
    up: migration_20261209_153223_shift_required_trainings.up,
    down: migration_20261209_153223_shift_required_trainings.down,
    name: '20261209_153223_shift_required_trainings',
  },
  {
    up: migration_20261213_100158_add_qualified_trainers.up,
    down: migration_20261213_100158_add_qualified_trainers.down,
    name: '20261213_100158_add_qualified_trainers',
  },
  {
    up: migration_20261213_131629_message_partly_sent_and_thank_you_text.up,
    down: migration_20261213_131629_message_partly_sent_and_thank_you_text.down,
    name: '20261213_131629_message_partly_sent_and_thank_you_text',
  },
  {
    up: migration_20261213_140145_new_time_emails_queue.up,
    down: migration_20261213_140145_new_time_emails_queue.down,
    name: '20261213_140145_new_time_emails_queue',
  },
  {
    up: migration_20261220_130504_add_skill_places.up,
    down: migration_20261220_130504_add_skill_places.down,
    name: '20261220_130504_add_skill_places',
  },
  {
    up: migration_20261220_160337_training_locations.up,
    down: migration_20261220_160337_training_locations.down,
    name: '20261220_160337_training_locations'
  },
];
