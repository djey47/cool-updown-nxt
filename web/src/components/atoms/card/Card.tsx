interface CardProps {
  children: React.ReactNode;
}

const Card = ({ children }: CardProps) => {
  return (
    <div className="flex h-auto w-full max-w-80 flex-col rounded bg-indigo-950 p-2 drop-shadow lg:h-full lg:w-80">
      { children }
    </div>
  );
};

export default Card;
