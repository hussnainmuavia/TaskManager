namespace MyFirstApi.Models;

public class TaskItem
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public bool IsCompleted { get; set; }

    public List<Item> Items { get; set; } = new();
}


public class Item
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public int TaskId { get; set; }

    public TaskItem Task { get; set; } = null!;
}

public record CreateTaskRequest(
    string Title,
    bool IsCompleted
);

public record UpdateTaskRequest(
    string Title,
    bool IsCompleted
);