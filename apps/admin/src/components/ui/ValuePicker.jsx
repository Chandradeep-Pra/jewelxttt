import { useRef } from 'react';
import { Combobox } from '@base-ui/react/combobox';
import { Check, ChevronDown, X } from 'lucide-react';

// shadcn/ui Base UI combobox with chips, styled for the Ranasaria admin.
// https://ui.shadcn.com/docs/components/base/combobox#multiple-selection
export function ValuePicker({ group, selected, onChange }) {
  const anchor = useRef(null);
  return (
    <Combobox.Root
      multiple
      items={group.values}
      value={selected}
      onValueChange={onChange}
      openOnInputClick
    >
      <Combobox.Chips ref={anchor} className="chips">
        <Combobox.Value>
          {(values) =>
            values.map((value) => (
              <Combobox.Chip className="chip" key={value}>
                {value}
                <Combobox.ChipRemove aria-label={'Remove ' + value}>
                  <X size={13} />
                </Combobox.ChipRemove>
              </Combobox.Chip>
            ))
          }
        </Combobox.Value>
        <Combobox.Input
          aria-label={'Search ' + group.name + ' values'}
          placeholder="Search values…"
        />
        <Combobox.Trigger aria-label={'Choose ' + group.name + ' values'}>
          <ChevronDown size={16} />
        </Combobox.Trigger>
      </Combobox.Chips>
      <Combobox.Portal>
        <Combobox.Positioner className="picker-position" anchor={anchor} sideOffset={6}>
          <Combobox.Popup className="picker-popup">
            <Combobox.Empty className="empty-option">No matching values</Combobox.Empty>
            <Combobox.List>
              {(value) => (
                <Combobox.Item className="option" key={value} value={value}>
                  <span className="check-box">
                    <Combobox.ItemIndicator>
                      <Check size={13} />
                    </Combobox.ItemIndicator>
                  </span>
                  {value}
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
