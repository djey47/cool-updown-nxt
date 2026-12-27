import { useEffect, useRef, useState } from 'react';
import { IoEllipsisVerticalSharp } from 'react-icons/io5';
import Button from '../button/Button';

export interface DropDownMenuItem {
  label: string;
  clickHandler: () => void;
}

interface DropDownMenuProps {
  items: DropDownMenuItem[];
}

const DropDownMenu = ({ items }: DropDownMenuProps) => {
  const [isDropDownMenuVisible, setDropDownMenuVisible] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isDropDownMenuVisible) return undefined;

    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setDropDownMenuVisible(false);
      }
    };

    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [isDropDownMenuVisible]);

  const handleDeviceDropDownClick = () => {
    setDropDownMenuVisible(!isDropDownMenuVisible);
  };

  const handleMenuAction = (clickHandler: () => void) => () => {
    setDropDownMenuVisible(false);
    clickHandler();
  };

  return (
    <div className="dropdown-menu relative" ref={menuRef}>
      <Button
        aria-expanded={isDropDownMenuVisible}
        aria-haspopup="menu"
        data-dropdown-toggle="deviceDropDownMenu"
        onClick={handleDeviceDropDownClick}
      >
        <IoEllipsisVerticalSharp />
      </Button>
      {isDropDownMenuVisible && (
      <div className="absolute z-50 top-0 left-full w-44 rounded-lg bg-white shadow-xl ring-1 ring-black/10 divide-y divide-gray-100 dark:bg-indigo-300/75">
        <ul className="py-2 text-sm text-gray-700 dark:text-gray-200" aria-labelledby="deviceDropdownCta">
          {items.map((mi) => (
            <li key={mi.label}>
              <button
                type="button"
                role="menuitem"
                onClick={handleMenuAction(mi.clickHandler)}
                className="block w-full cursor-pointer px-4 py-2 text-left transition-colors hover:bg-indigo-200 hover:text-indigo-950 focus:bg-indigo-200 focus:text-indigo-950 focus:outline-none active:bg-indigo-300"
              >
                {mi.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
      )}
    </div>
  );
};

export default DropDownMenu;