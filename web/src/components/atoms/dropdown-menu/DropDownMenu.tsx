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
      <div className="absolute top-0 left-full bg-white divide-y divide-gray-100 rounded-lg shadow w-44 dark:bg-indigo-300/75">
        <ul className="py-2 text-sm text-gray-700 dark:text-gray-200" aria-labelledby="deviceDropdownCta">
          {items.map((mi) => (
            <li key={mi.label}>
              <button type="button" onClick={handleMenuAction(mi.clickHandler)} className="block w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-indigo-900 dark:hover:text-white cursor-pointer">{mi.label}</button>
            </li>
          ))}
        </ul>
      </div>
      )}
    </div>
  );
};

export default DropDownMenu;