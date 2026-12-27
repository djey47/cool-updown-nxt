interface CardProps {
  children: React.ReactNode;
}

const Card = ({ children }: CardProps) => {
  return (
    <div className="flex h-full w-80 flex-col rounded bg-indigo-950 p-2 drop-shadow">
      { children }
    </div>
  );
};

export default Card;
