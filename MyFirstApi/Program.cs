
using MyFirstApi.Models;
using MyFirstApi.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// ==========================================
// CORS CONFIGURATION
// ==========================================

builder.Services.AddCors(options =>
{
    options.AddPolicy("AngularApp", policy =>
    {
        policy.WithOrigins(
            "http://localhost:4200",
            "https://kind-rock-060a52c0f.6.azurestaticapps.net"
        )
        .AllowAnyHeader()
        .AllowAnyMethod();
    });
});

// ==========================================
// DATABASE CONFIGURATION
// ==========================================
    
builder.Services.AddDbContext<AppDbContext>(options =>
{
    options.UseSqlite(
        builder.Configuration.GetConnectionString(
            "DefaultConnection"
        )
    );
});

var app = builder.Build();
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider
        .GetRequiredService<AppDbContext>();

    db.Database.Migrate();
}

app.UseCors("AngularApp");

// ==========================================
// GET ALL TASKS
// GET /api/tasks
// ==========================================

app.MapGet("/api/tasks", async (AppDbContext db) =>
{
    var tasks = await db.Tasks
        .AsNoTracking()
        .Include(t => t.Items)
        .ToListAsync();

    return Results.Ok(tasks);
});

// ==========================================
// SEARCH TASKS
// GET /api/tasks/search?title=Learn
// GET /api/tasks/search?completed=true
// ==========================================

app.MapGet("/api/tasks/search", async (
    string? title,
    bool? completed,
    AppDbContext db) =>
{
    var query = db.Tasks
        .AsNoTracking()
        .Include(t => t.Items)
        .AsQueryable();

    if (!string.IsNullOrWhiteSpace(title))
    {
        var searchTitle = title.Trim().ToLower();

        query = query.Where(t =>
            t.Title.ToLower().Contains(searchTitle)
        );
    }

    if (completed.HasValue)
    {
        query = query.Where(t =>
            t.IsCompleted == completed.Value
        );
    }

    var tasks = await query.ToListAsync();

    return Results.Ok(tasks);
});

// ==========================================
// GET TASK BY ID
// GET /api/tasks/1
// ==========================================

app.MapGet("/api/tasks/{id:int}", async (
    int id,
    AppDbContext db) =>
{
    var task = await db.Tasks
        .AsNoTracking()
        .Include(t => t.Items)
        .FirstOrDefaultAsync(t => t.Id == id);

    if (task is null)
    {
        return Results.NotFound(new
        {
            message = "Task not found"
        });
    }

    return Results.Ok(task);
});

// ==========================================
// CREATE TASK
// POST /api/tasks
// ==========================================

app.MapPost("/api/tasks", async (
    CreateTaskRequest request,
    AppDbContext db) =>
{
    if (string.IsNullOrWhiteSpace(request.Title) ||
        request.Title.Trim().Length > 100)
    {
        return Results.BadRequest(new
        {
            message = "Title must contain 1-100 characters."
        });
    }

    var newTask = new TaskItem
    {
        Title = request.Title.Trim(),
        IsCompleted = request.IsCompleted,
        Items = new List<Item>()
    };

    db.Tasks.Add(newTask);

    await db.SaveChangesAsync();

    return Results.Created(
        $"/api/tasks/{newTask.Id}",
        newTask
    );
});

// ==========================================
// UPDATE TASK
// PUT /api/tasks/1
// ==========================================

app.MapPut("/api/tasks/{id:int}", async (
    int id,
    UpdateTaskRequest request,
    AppDbContext db) =>
{
    var existingTask = await db.Tasks
        .Include(t => t.Items)
        .FirstOrDefaultAsync(t => t.Id == id);

    if (existingTask is null)
    {
        return Results.NotFound(new
        {
            message = "Task not found"
        });
    }

    if (string.IsNullOrWhiteSpace(request.Title) ||
        request.Title.Trim().Length > 100)
    {
        return Results.BadRequest(new
        {
            message = "Title must contain 1-100 characters."
        });
    }

    existingTask.Title = request.Title.Trim();
    existingTask.IsCompleted = request.IsCompleted;

    await db.SaveChangesAsync();

    return Results.Ok(existingTask);
});

// ==========================================
// DELETE TASK
// DELETE /api/tasks/1
// ==========================================

app.MapDelete("/api/tasks/{id:int}", async (
    int id,
    AppDbContext db) =>
{
    var task = await db.Tasks.FindAsync(id);

    if (task is null)
    {
        return Results.NotFound(new
        {
            message = "Task not found"
        });
    }

    db.Tasks.Remove(task);

    await db.SaveChangesAsync();

    return Results.NoContent();
});

app.Run();
