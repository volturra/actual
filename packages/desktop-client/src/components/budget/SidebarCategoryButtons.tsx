import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type { CategoryEntity } from '@actual-app/core/types/models/category';

import { NotesButton } from '#components/NotesButton';
import { useFeatureFlag } from '#hooks/useFeatureFlag';
import { useNotes } from '#hooks/useNotes';

import { CategoryAutomationButton } from './goals/CategoryAutomationButton';

type SidebarCategoryButtonsProps = {
  category: CategoryEntity;
  dragging: boolean;
  goalsShown: boolean;
  /**
   * Whether the row has been hovered. The notes button is hidden
   * (`display: none`) until then unless the category has a note.
   */
  showHoverButtons: boolean;
};

export const SidebarCategoryButtons = ({
  category,
  dragging,
  goalsShown,
  showHoverButtons,
}: SidebarCategoryButtonsProps) => {
  const isGoalTemplatesEnabled = useFeatureFlag('goalTemplatesEnabled');
  const notes = useNotes(category.id) || '';
  const hasTemplates =
    !!category.goal_def?.length || !!category.cleanup_def?.length;
  const notesPlaceholderShown =
    !goalsShown && isGoalTemplatesEnabled && hasTemplates;

  return (
    <>
      <View style={{ flex: 1 }} />
      {!goalsShown &&
        isGoalTemplatesEnabled &&
        (showHoverButtons || notes || hasTemplates) && (
          <View style={{ flexShrink: 0 }}>
            <CategoryAutomationButton
              category={category}
              style={dragging ? { color: 'currentColor' } : undefined}
              defaultColor={theme.pageTextLight}
              showPlaceholder={!!notes}
            />
          </View>
        )}
      <View style={{ flexShrink: 0 }}>
        {(showHoverButtons || notes || notesPlaceholderShown) && (
          <NotesButton
            id={category.id}
            style={dragging ? { color: 'currentColor' } : undefined}
            defaultColor={theme.pageTextLight}
            showPlaceholder={notesPlaceholderShown}
          />
        )}
      </View>
    </>
  );
};
