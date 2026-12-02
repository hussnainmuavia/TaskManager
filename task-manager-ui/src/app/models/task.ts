
export interface Item {
  id: number;
  title: string;
}

export interface Task {
  id: number;
  title: string;
  isCompleted: boolean;
  items: Item[];
}
