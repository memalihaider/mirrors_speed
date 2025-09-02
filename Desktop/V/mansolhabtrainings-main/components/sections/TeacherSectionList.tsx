import { Section } from "@prisma/client";
import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult,
} from "@hello-pangea/dnd";
import { useEffect, useState } from "react";
import { Grip, Pencil, Brain } from "lucide-react";
import { useRouter } from "next/navigation";

interface TeacherSectionListProps {
  items: Section[];
  onReorder: (updateData: { id: string; position: number }[]) => void;
  onEdit: (id: string) => void;
  courseId: string;
}

const TeacherSectionList = ({ items, onReorder, onEdit, courseId }: TeacherSectionListProps) => {
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const [sections, setSections] = useState(items);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    setSections(items);
  }, [items]);

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const items = Array.from(sections);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    const startIndex = Math.min(result.source.index, result.destination.index);
    const endIndex = Math.max(result.source.index, result.destination.index);

    const updatedSections = items.slice(startIndex, endIndex + 1);

    setSections(items);

    const bulkUpdateData = updatedSections.map((section) => ({
      id: section.id,
      position: items.findIndex((item) => item.id === section.id),
    }));

    onReorder(bulkUpdateData);
  };

  if (!isMounted) return null;

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <Droppable droppableId="sections">
        {(provided) => (
          <div
            {...provided.droppableProps}
            ref={provided.innerRef}
            className={`${
              sections.length > 0 ? "my-10" : "mt-7"
            } flex flex-col gap-5`}
          >
            {sections.map((section, index) => (
              <Draggable
                key={section.id}
                draggableId={section.id}
                index={index}
              >
                {(provided) => (
                  <div
                    {...provided.draggableProps}
                    ref={provided.innerRef}
                    className="flex items-center bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg text-sm font-medium p-3 hover:shadow-md transition-all duration-200"
                  >
                    <div {...provided.dragHandleProps}>
                      <Grip className="h-4 w-4 cursor-pointer mr-4 text-green-600 hover:text-green-700" />
                    </div>
                    <span className="text-slate-800">{section.title}</span>
                    <div className="ml-auto flex items-center gap-2">
                      <div
                        className="cursor-pointer p-1 rounded hover:bg-green-100 transition-colors"
                        onClick={() => router.push(`/teacher/courses/${courseId}/sections/${section.id}/quiz`)}
                        title="Manage Quiz"
                      >
                        <Brain className="h-4 w-4 hover:text-purple-600 text-purple-500" />
                      </div>
                      <div
                        className="cursor-pointer p-1 rounded hover:bg-green-100 transition-colors"
                        onClick={() => onEdit(section.id)}
                        title="Edit Section"
                      >
                        <Pencil className="h-4 w-4 text-green-600 hover:text-green-700" />
                      </div>
                    </div>
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
};

export default TeacherSectionList;