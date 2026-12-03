# Automigrations summary

These files could not be migrated automatically.
Update them by hand.
A section disappears once its migration runs again without failures.
Delete this file when you are done.

## globaltypes-default-value

| File                                | Reason                                                                                                      |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `packages/ui/.storybook/preview.js` | line 18: Cannot edit 'globalTypes' because the config also exports it by name. Set initialGlobals manually. |

## story-sort-to-main

| File                             | Reason                                                                                                                                                                                                                                                                                                             |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `packages/ui/.storybook/main.js` | Cannot automigrate storySort: packages/ui/.storybook/preview.js cannot be edited: Cannot edit 'parameters' because the config also exports it by name. Storybook no longer reads parameters.options.storySort from the preview. Move it to storySorts in the main config manually and remove the preview property. |
