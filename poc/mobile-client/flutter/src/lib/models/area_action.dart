// Named AreaAction because Flutter already has an `Action` class.
enum ActionStatus { running, stopped }

class AreaAction {
  const AreaAction({
    required this.id,
    required this.name,
    required this.description,
    required this.service,
    required this.status,
  });

  final String id;
  final String name;
  final String description;
  final String service;
  final ActionStatus status;

  bool get isRunning => status == ActionStatus.running;

  AreaAction copyWith({ActionStatus? status}) => AreaAction(
    id: id,
    name: name,
    description: description,
    service: service,
    status: status ?? this.status,
  );
}
