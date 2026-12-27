import { IoSettings } from 'react-icons/io5';
import Button from '../../atoms/button/Button';
import Divider from '../../atoms/divider/Divider';

interface BannerProps {
  activeSection: 'dashboard' | 'logs';
  onDashboardClick: () => void;
  onLogsClick: () => void;
}

const Banner = ({ activeSection, onDashboardClick, onLogsClick }: BannerProps) => (
  <div className="flex justify-between bg-indigo-950 p-2 drop-shadow rounded text-white">
    <div className="flex justify-between gap-2 items-center">
      <span className="text-xl font-semibold uppercase tracking-[0.2em]">
        COOL-UPDOWN-NXT
      </span>
      <Divider direction="vertical" />
      <Button className={activeSection === 'dashboard' ? 'bg-indigo-800' : ''} onClick={onDashboardClick}>
        Dashboard
      </Button>
      <Button className={activeSection === 'logs' ? 'bg-indigo-800' : ''} onClick={onLogsClick}>
        Server logs
      </Button>
      <Divider direction="vertical" />
      <Button aria-label="Settings">
        <IoSettings />
      </Button>
    </div>
  </div>
);

export default Banner;
