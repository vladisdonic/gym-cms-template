import * as migration_20261112_211220_initial from './20261112_211220_initial';
import * as migration_20261112_215745_cms_schema from './20261112_215745_cms_schema';
import * as migration_20261113_233245_r2_object_key from './20261113_233245_r2_object_key';
import * as migration_20261114_141829_live_preview_autosave from './20261114_141829_live_preview_autosave';
import * as migration_20261115_203108_pages_builder from './20261115_203108_pages_builder';
import * as migration_20261116_225058_mcp_api_keys from './20261116_225058_mcp_api_keys';
import * as migration_20261118_220333_mcp_m4a_tools from './20261118_220333_mcp_m4a_tools';
import * as migration_20261119_230731_updated_by from './20261119_230731_updated_by';

export const migrations = [
  {
    up: migration_20261112_211220_initial.up,
    down: migration_20261112_211220_initial.down,
    name: '20261112_211220_initial',
  },
  {
    up: migration_20261112_215745_cms_schema.up,
    down: migration_20261112_215745_cms_schema.down,
    name: '20261112_215745_cms_schema',
  },
  {
    up: migration_20261113_233245_r2_object_key.up,
    down: migration_20261113_233245_r2_object_key.down,
    name: '20261113_233245_r2_object_key',
  },
  {
    up: migration_20261114_141829_live_preview_autosave.up,
    down: migration_20261114_141829_live_preview_autosave.down,
    name: '20261114_141829_live_preview_autosave',
  },
  {
    up: migration_20261115_203108_pages_builder.up,
    down: migration_20261115_203108_pages_builder.down,
    name: '20261115_203108_pages_builder',
  },
  {
    up: migration_20261116_225058_mcp_api_keys.up,
    down: migration_20261116_225058_mcp_api_keys.down,
    name: '20261116_225058_mcp_api_keys',
  },
  {
    up: migration_20261118_220333_mcp_m4a_tools.up,
    down: migration_20261118_220333_mcp_m4a_tools.down,
    name: '20261118_220333_mcp_m4a_tools',
  },
  {
    up: migration_20261119_230731_updated_by.up,
    down: migration_20261119_230731_updated_by.down,
    name: '20261119_230731_updated_by'
  },
];
