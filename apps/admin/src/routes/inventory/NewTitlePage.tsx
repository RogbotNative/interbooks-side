import { useCreateTitle } from '@bookz/api-client';
import { useLocation, useNavigate } from 'react-router';
import { BackToTitles } from './BackToTitles';
import { useRefreshCatalogue } from './invalidate';
import { InventoryNav } from './InventoryNav';
import { readNavState, type InventoryNavState } from './navState';
import { TitleForm } from './TitleForm';
import { emptyTitleForm, validateCreate } from './titleFormValues';

/** /inventory/titles/new: add a title, then go on to its page to add copies. */
export function NewTitlePage() {
  const create = useCreateTitle();
  const refresh = useRefreshCatalogue();
  const navigate = useNavigate();
  const { listSearch } = readNavState(useLocation().state);

  return (
    <div>
      <InventoryNav />
      <BackToTitles />
      <TitleForm
        initial={emptyTitleForm}
        validate={(values) => validateCreate(values)}
        save={async (data) => {
          const title = await create.mutateAsync({ data });
          void refresh();
          const state: InventoryNavState = { listSearch, added: true };
          await navigate(`/inventory/titles/${title.id}`, { state });
        }}
        submitLabel="Add title"
      />
    </div>
  );
}
